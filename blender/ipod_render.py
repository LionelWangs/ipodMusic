import argparse
import json
import math
import os
import sys

import bpy
from mathutils import Vector


SKINS = {
    "classic": {
        "body": (0.46, 0.49, 0.51, 1.0),
        "body_metallic": 0.92,
        "body_roughness": 0.3,
        "face": (0.86, 0.87, 0.865, 1.0),
        "face_metallic": 0.02,
        "face_roughness": 0.34,
        "wheel": (0.9, 0.905, 0.895, 1.0),
        "wheel_metallic": 0.04,
        "wheel_roughness": 0.36,
        "bezel": (0.025, 0.03, 0.032, 1.0),
        "glass": (0.06, 0.075, 0.065, 1.0),
        "accent": (0.42, 0.48, 0.42, 1.0),
    },
    "midnight": {
        "body": (0.004, 0.006, 0.007, 1.0),
        "body_metallic": 0.16,
        "body_roughness": 0.38,
        "face": (0.0015, 0.0025, 0.003, 1.0),
        "face_metallic": 0.0,
        "face_roughness": 0.34,
        "wheel": (0.003, 0.004, 0.005, 1.0),
        "wheel_metallic": 0.04,
        "wheel_roughness": 0.4,
        "bezel": (0.006, 0.007, 0.008, 1.0),
        "glass": (0.005, 0.006, 0.007, 1.0),
        "accent": (0.8, 0.08, 0.055, 1.0),
    },
    "clear": {
        "body": (0.3, 0.58, 0.54, 0.65),
        "body_metallic": 0.0,
        "body_roughness": 0.08,
        "face": (0.34, 0.66, 0.61, 0.34),
        "face_metallic": 0.0,
        "face_roughness": 0.06,
        "wheel": (0.38, 0.68, 0.63, 0.34),
        "wheel_metallic": 0.0,
        "wheel_roughness": 0.08,
        "bezel": (0.008, 0.016, 0.015, 1.0),
        "glass": (0.015, 0.06, 0.052, 1.0),
        "accent": (0.66, 0.32, 0.15, 1.0),
    },
}


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.materials,
        bpy.data.lights,
        bpy.data.cameras,
    ):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def make_material(name, color, metallic, roughness, transmission=0.0, coat=0.0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color = color
    bsdf = material.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Coat Roughness" in bsdf.inputs:
        bsdf.inputs["Coat Roughness"].default_value = 0.08
    if transmission > 0:
        material.surface_render_method = "DITHERED"
        if hasattr(material, "use_transparency_overlap"):
            material.use_transparency_overlap = False
    if "IOR Level" in bsdf.inputs:
        bsdf.inputs["IOR Level"].default_value = (
            0.12 if name in {"Body", "Faceplate", "Click wheel"} else 0.5
        )
    return material


def add_surface_grain(material, scale, strength):
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    texture_coordinates = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    bump = nodes.new("ShaderNodeBump")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 2.0
    noise.inputs["Roughness"].default_value = 0.62
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.015
    links.new(texture_coordinates.outputs["Generated"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])


def assign_material(obj, material):
    obj.data.materials.append(material)


def rounded_box(name, location, dimensions, radius, material, segments=7):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel = obj.modifiers.new("Soft machined edges", "BEVEL")
    bevel.width = radius
    bevel.segments = segments
    bevel.limit_method = "ANGLE"
    assign_material(obj, material)
    return obj


def cylinder(name, location, radius, depth, material, vertices=160):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=depth,
        location=location,
    )
    obj = bpy.context.object
    obj.name = name
    bevel = obj.modifiers.new("Machined circular edge", "BEVEL")
    bevel.width = min(depth * 0.35, radius * 0.04)
    bevel.segments = 5
    assign_material(obj, material)
    return obj


def torus(name, location, major_radius, minor_radius, material):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_radius,
        minor_radius=minor_radius,
        major_segments=160,
        minor_segments=16,
        location=location,
    )
    obj = bpy.context.object
    obj.name = name
    assign_material(obj, material)
    return obj


def add_label(name, text, location, size, material, extrude=0.001):
    bpy.ops.object.text_add(location=location, rotation=(0, math.pi, 0))
    obj = bpy.context.object
    obj.name = name
    obj.data.body = text
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = extrude
    obj.data.bevel_depth = extrude * 0.45
    assign_material(obj, material)
    return obj


def add_front_label(name, text, location, size, material, extrude=0.0007):
    bpy.ops.object.text_add(location=location, rotation=(0, 0, 0))
    obj = bpy.context.object
    obj.name = name
    obj.data.body = text
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = extrude
    obj.data.bevel_depth = extrude * 0.35
    assign_material(obj, material)
    return obj


def add_area_light(name, location, energy, size, color):
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    data.color = color
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    direction = Vector((0, 0, 0)) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return obj


def setup_camera_and_lights():
    camera_data = bpy.data.cameras.new("Ortho product camera")
    camera = bpy.data.objects.new("Ortho product camera", camera_data)
    bpy.context.collection.objects.link(camera)
    camera.location = (0, 0, 8)
    camera.rotation_euler = (0, 0, 0)
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 3.82
    bpy.context.scene.camera = camera

    add_area_light(
        "Large softbox",
        (-3.2, -3.8, 5.2),
        620,
        4.0,
        (1.0, 0.96, 0.9),
    )
    add_area_light(
        "Cool fill",
        (3.4, -1.6, 4.0),
        260,
        3.2,
        (0.72, 0.84, 1.0),
    )
    add_area_light(
        "Rim light",
        (1.8, 3.8, 5.5),
        1050,
        2.6,
        (1.0, 0.82, 0.68),
    )
    add_area_light(
        "Top strip",
        (0, 0, 6.4),
        240,
        2.0,
        (1.0, 1.0, 1.0),
    )
    add_area_light(
        "Rear key",
        (-2.8, 1.8, -4.6),
        720,
        3.2,
        (0.78, 0.86, 1.0),
    )
    add_area_light(
        "Rear rim",
        (2.5, -1.6, -4.2),
        540,
        2.4,
        (1.0, 0.82, 0.68),
    )
    return camera


def position_camera(camera, angle_degrees):
    angle = math.radians(angle_degrees)
    radius = 8.0
    camera.location = (
        radius * math.sin(angle),
        0,
        radius * math.cos(angle),
    )
    camera.rotation_euler = (0, angle, 0)


def create_screen_texture(texture_path):
    if not texture_path or not os.path.exists(texture_path):
        return None

    image = bpy.data.images.load(texture_path, check_existing=True)
    material = bpy.data.materials.new("Baked screen UI")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    texture.interpolation = "Linear"
    texture.extension = "CLIP"
    emission.inputs["Strength"].default_value = 0.9
    links.new(texture.outputs["Color"], emission.inputs["Color"])
    links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


# Matches the DOM screen backgrounds so the hardware layer never flashes a
# bright glass patch when the live UI is rotated away from the baked bezel.
SCREEN_BG = {
    "classic": "#c9d1c4",
    "midnight": "#050606",
    "clear": "#17302e",
}


def hex_to_linear(value):
    raw = value.lstrip("#")
    channels = [int(raw[index : index + 2], 16) / 255 for index in (0, 2, 4)]
    return tuple(
        channel / 12.92
        if channel <= 0.04045
        else ((channel + 0.055) / 1.055) ** 2.4
        for channel in channels
    ) + (1.0,)


def create_blank_screen_material(skin_name):
    material = bpy.data.materials.new("Blank screen UI")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()

    output = nodes.new("ShaderNodeOutputMaterial")
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = hex_to_linear(
        SCREEN_BG[skin_name]
    )
    emission.inputs["Strength"].default_value = 1.0
    links.new(emission.outputs["Emission"], output.inputs["Surface"])
    return material


def create_device(skin_name, screen_texture=None, bake_ui=False):
    palette = SKINS[skin_name]
    transmission = 0.82 if skin_name == "clear" else 0.0
    body_material = make_material(
        "Body",
        palette["body"],
        palette["body_metallic"],
        palette["body_roughness"],
        transmission=transmission,
        coat=0.5,
    )
    face_material = make_material(
        "Faceplate",
        palette["face"],
        palette["face_metallic"],
        palette["face_roughness"],
        transmission=0.52 if skin_name == "clear" else 0.0,
        coat=0.65,
    )
    wheel_material = make_material(
        "Click wheel",
        palette["wheel"],
        palette["wheel_metallic"],
        palette["wheel_roughness"],
        transmission=0.38 if skin_name == "clear" else 0.0,
        coat=0.55,
    )
    wheel_edge_material = make_material(
        "Wheel machined edge",
        (0.46, 0.49, 0.5, 1.0)
        if skin_name != "midnight"
        else (0.08, 0.085, 0.09, 1.0),
        0.9,
        0.22,
    )
    bezel_material = make_material(
        "Screen bezel",
        palette["bezel"],
        0.25,
        0.16,
        coat=0.8,
    )
    glass_material = make_material(
        "Screen glass",
        palette["glass"],
        0.08,
        0.055,
        transmission=0.15,
        coat=1.0,
    )
    accent_material = make_material(
        "Accent",
        palette["accent"],
        0.8,
        0.2,
    )
    plate_material = make_material(
        "Rear nameplate",
        (0.42, 0.45, 0.46, 1.0)
        if skin_name == "classic"
        else (0.07, 0.075, 0.078, 1.0)
        if skin_name == "midnight"
        else (0.18, 0.36, 0.33, 0.8),
        0.74,
        0.28,
        transmission=0.18 if skin_name == "clear" else 0.0,
    )
    engraving_material = make_material(
        "Serial engraving",
        (0.055, 0.06, 0.062, 1.0)
        if skin_name == "classic"
        else (0.72, 0.74, 0.73, 1.0),
        0.62,
        0.32,
    )

    if skin_name == "classic":
        add_surface_grain(face_material, 170, 0.08)
        add_surface_grain(wheel_material, 210, 0.045)
    elif skin_name == "clear":
        add_surface_grain(face_material, 220, 0.018)

    rounded_box(
        "Main shell",
        (0, 0, 0),
        (2.02, 3.46, 0.34),
        0.14,
        body_material,
        segments=10,
    )
    rounded_box(
        "Inset faceplate",
        (0, 0, 0.155),
        (1.94, 3.38, 0.05),
        0.115,
        face_material,
        segments=9,
    )
    rounded_box(
        "Faceplate inner seam",
        (0, 0, 0.184),
        (1.885, 3.325, 0.012),
        0.095,
        wheel_edge_material,
        segments=7,
    )
    rounded_box(
        "Faceplate surface",
        (0, 0, 0.193),
        (1.865, 3.305, 0.012),
        0.092,
        face_material,
        segments=7,
    )
    rounded_box(
        "Rear nameplate",
        (0, -0.55, -0.177),
        (1.42, 0.9, 0.018),
        0.055,
        plate_material,
        segments=6,
    )
    add_label(
        "Rear product name",
        "LIONEL MUSIC",
        (0, -0.88, -0.193),
        0.115,
        engraving_material,
    )
    add_label(
        "Rear model",
        "MODEL LM-A1   ·   80 GB",
        (0, -0.62, -0.193),
        0.052,
        engraving_material,
    )
    add_label(
        "Rear serial",
        "SERIAL NO. LM1204A0001",
        (0, -0.43, -0.193),
        0.045,
        engraving_material,
    )
    add_label(
        "Rear origin",
        "DESIGNED IN SHANGHAI",
        (0, -0.03, -0.193),
        0.036,
        engraving_material,
    )

    # Screen frame and recessed glass.
    rounded_box(
        "Screen bezel",
        (0, 0.53, 0.215),
        (1.58, 1.15, 0.06),
        0.045,
        bezel_material,
        segments=7,
    )
    rounded_box(
        "Screen glass",
        (0, 0.53, 0.252),
        (1.43, 1.0, 0.015),
        0.016,
        glass_material,
        segments=5,
    )
    screen_material = (
        create_screen_texture(screen_texture)
        if bake_ui
        else create_blank_screen_material(skin_name)
    )
    if screen_material:
        bpy.ops.mesh.primitive_plane_add(
            size=1,
            location=(0, 0.53, 0.263),
        )
        screen_plane = bpy.context.object
        screen_plane.name = "Screen UI layer"
        screen_plane.dimensions = (1.43, 1.0, 1)
        bpy.ops.object.transform_apply(
            location=False,
            rotation=False,
            scale=True,
        )
        assign_material(screen_plane, screen_material)

    # Mechanical wheel stack.
    wheel_z = 0.24
    cylinder("Wheel outer bevel", (0, -0.72, wheel_z), 0.61, 0.07, wheel_edge_material)
    cylinder("Wheel surface", (0, -0.72, wheel_z + 0.055), 0.59, 0.055, wheel_material)
    torus(
        "Wheel machined groove",
        (0, -0.72, wheel_z + 0.104),
        0.555,
        0.012,
        wheel_edge_material,
    )
    cylinder(
        "Center key outer edge",
        (0, -0.72, wheel_z + 0.11),
        0.214,
        0.06,
        wheel_edge_material,
    )
    cylinder(
        "Center key",
        (0, -0.72, wheel_z + 0.155),
        0.197,
        0.035,
        wheel_material,
    )
    torus(
        "Center key groove",
        (0, -0.72, wheel_z + 0.181),
        0.14,
        0.007,
        wheel_edge_material,
    )
    # Runtime UI is drawn in the DOM. Baking labels into the hardware frames
    # would duplicate them (and freeze the menu state), so opt in explicitly.
    if bake_ui:
        add_front_label(
            "Wheel menu label",
            "MENU",
            (0, -0.245, wheel_z + 0.196),
            0.055,
            engraving_material,
        )
        add_front_label(
            "Wheel previous label",
            "<<",
            (-0.43, -0.72, wheel_z + 0.19),
            0.09,
            engraving_material,
        )
        add_front_label(
            "Wheel next label",
            ">>",
            (0.43, -0.72, wheel_z + 0.19),
            0.09,
            engraving_material,
        )
        add_front_label(
            "Wheel play label",
            ">",
            (0, -1.09, wheel_z + 0.19),
            0.09,
            engraving_material,
        )

    if skin_name == "midnight":
        torus(
            "Red indicator ring",
            (0, -0.72, wheel_z + 0.108),
            0.575,
            0.005,
            accent_material,
        )

    if skin_name == "clear":
        copper = make_material(
            "Copper chassis",
            (0.57, 0.22, 0.075, 1.0),
            0.86,
            0.3,
        )
        circuit = make_material(
            "Internal board",
            (0.02, 0.12, 0.095, 1.0),
            0.35,
            0.42,
        )
        rounded_box(
            "Copper spine",
            (0.72, 0, 0.06),
            (0.08, 3.0, 0.04),
            0.03,
            copper,
            segments=5,
        )
        rounded_box(
            "Internal board",
            (-0.34, -0.1, 0.055),
            (0.7, 2.55, 0.03),
            0.045,
            circuit,
            segments=5,
        )
        torus(
            "Copper coil",
            (0.1, -0.56, 0.08),
            0.22,
            0.018,
            copper,
        )


def configure_render(output_path, sample_count, width=1200, height=2000):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "GPU"
    scene.cycles.samples = sample_count
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = output_path
    scene.render.use_file_extension = True
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -0.35

    scene.world.color = (0.015, 0.017, 0.018)
    world = scene.world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.035, 0.04, 0.045, 1.0)
    background.inputs["Strength"].default_value = 0.45

    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True


def render_skin_views(
    skin,
    output_dir,
    samples,
    view_count,
    width,
    height,
    screen_texture,
    bake_ui,
):
    clear_scene()
    camera = setup_camera_and_lights()
    create_device(skin, screen_texture, bake_ui)
    views = []
    for index in range(view_count):
        angle = round(index * 360 / view_count)
        filename = f"{skin}-a{index:03d}.png"
        output_path = os.path.join(output_dir, filename)
        position_camera(camera, angle)
        configure_render(output_path, samples, width, height)
        bpy.ops.render.render(write_still=True)
        views.append({"angle": angle, "hardware": filename})
    return views


def parse_args():
    args = sys.argv
    script_args = args[args.index("--") + 1 :] if "--" in args else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True)
    parser.add_argument("--samples", type=int, default=64)
    parser.add_argument("--views", type=int, default=24)
    parser.add_argument("--width", type=int, default=800)
    parser.add_argument("--height", type=int, default=1333)
    parser.add_argument("--screen-texture", default="")
    parser.add_argument(
        "--bake-ui",
        action="store_true",
        help="Bake a static screen and wheel labels into the frames (default: hardware only)",
    )
    parser.add_argument(
        "--skins",
        nargs="+",
        choices=tuple(SKINS.keys()),
        default=list(SKINS.keys()),
    )
    return parser.parse_args(script_args)


def main():
    args = parse_args()
    os.makedirs(args.out, exist_ok=True)
    rendered = {}
    for skin in args.skins:
        rendered[skin] = render_skin_views(
            skin,
            args.out,
            args.samples,
            args.views,
            args.width,
            args.height,
            args.screen_texture,
            args.bake_ui,
        )

    manifest = {
        "canvas": {"width": args.width, "height": args.height},
        "camera": {"type": "orthographic", "orthoScale": 3.82},
        "layers": {
            skin: {
                "views": views,
                "screen": {
                    "left": 0.188,
                    "top": 0.230,
                    "width": 0.624,
                    "height": 0.262,
                },
                "wheel": {
                    "centerX": 0.5,
                    "centerY": 0.688,
                    "diameter": 0.514,
                },
            }
            for skin, views in rendered.items()
        },
    }
    manifest_path = os.path.join(args.out, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as file:
        json.dump(manifest, file, ensure_ascii=False, indent=2)
    print(f"Rendered {len(rendered)} skin(s) to {args.out}")


if __name__ == "__main__":
    main()
