export function joinLoop(buffer: AudioBuffer) {
  const count = Math.floor(buffer.sampleRate * 0.04);
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const data = buffer.getChannelData(i);
    for (let j = 0; j < count; j++) {
      const a = Math.sin(((j / (count - 1)) * Math.PI) / 2) ** 2;
      const k = data.length - count + j;
      data[k] = data[k] * (1 - a) + data[j] * a;
    }
  }
}
