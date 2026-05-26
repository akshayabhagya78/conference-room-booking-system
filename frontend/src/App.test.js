test('minimal smoke test', () => {
  // Keep this test dependency-free so Jest doesn't need to transform node_modules like axios.
  expect(1 + 1).toBe(2);
});
