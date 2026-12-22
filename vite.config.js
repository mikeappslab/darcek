export default {
  base: "./",
  optimizeDeps: {
    include: [
      "three/examples/jsm/utils/BufferGeometryUtils.js",
      "three/addons/loaders/GLTFLoader.js",
    ],
  },
  build: { chunkSizeWarningLimit: 2600 },
};
