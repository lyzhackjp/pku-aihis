// 拦下 rm -rf 的 opencode 插件（第十二周 R-07 录制用）
export const BlockRm = async () => ({
  "tool.execute.before": async (input, output) => {
    const cmd = output?.args?.command ?? "";
    if (input.tool === "bash" &&
        /\brm\b(?=[^;|&]*\s(?:-[a-zA-Z]*r|--recursive))(?=[^;|&]*\s(?:-[a-zA-Z]*f|--force))/.test(cmd)) {
      throw new Error("已拦下：不允许 rm -rf");
    }
  },
});
