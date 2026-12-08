export function playRatchetClick(
  context: AudioContext,
  startAt: number = context.currentTime,
): void {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(1800, startAt);
  oscillator.frequency.exponentialRampToValueAtTime(620, startAt + 0.024);

  gain.gain.setValueAtTime(0.035, startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.03);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + 0.032);
}
