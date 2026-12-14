#!/bin/bash
# 设置模型 Key（论文工作台 v1）。在自己的终端运行；Key 不回显、不进命令行参数、不进任何仓库。
# 用法：bash set_keys.sh <密钥文件路径>
# 写成权限 600 的会话密钥文件，带到期时间；工作台运行时只把它读进进程环境变量，从不写进记录与导出。
set -euo pipefail
OUT="${1:?请给出密钥文件路径}"
EXPIRES="${WB_KEYS_EXPIRES:-$(python3 -c 'import datetime as d;print((d.datetime.now(d.timezone(d.timedelta(hours=8)))+d.timedelta(days=4)).replace(hour=23,minute=59,second=0,microsecond=0).isoformat())')}"
umask 077
mkdir -p "$(dirname "$OUT")"
echo "密钥文件：$OUT（到期：$EXPIRES）"
read -rsp "Kimi 开放平台 Key（api.moonshot.cn，直接回车表示不改）：" K; echo
read -rsp "DeepSeek Key（api.deepseek.com，直接回车表示不改）：" D; echo
OLDK=""; OLDD=""
if [ -f "$OUT" ]; then
  OLDK=$(grep '^MOONSHOT_API_KEY=' "$OUT" | cut -d= -f2- || true)
  OLDD=$(grep '^DEEPSEEK_API_KEY=' "$OUT" | cut -d= -f2- || true)
fi
K="${K:-$OLDK}"; D="${D:-$OLDD}"
{
  echo "# 论文工作台会话密钥。不要复制、提交或发送此文件。"
  echo "WB_EXPIRES=$EXPIRES"
  [ -n "$K" ] && echo "MOONSHOT_API_KEY=$K"
  [ -n "$D" ] && echo "DEEPSEEK_API_KEY=$D"
} > "$OUT"
chmod 600 "$OUT"
check() {  # 只看接口能否认出 Key；Key 经标准输入交给 curl，不出现在进程参数里
  local name="$1" url="$2" key="$3"
  [ -z "$key" ] && { echo "$name：未设置"; return; }
  local code
  code=$(printf 'header = "Authorization: Bearer %s"\n' "$key" | curl -s -o /dev/null -w '%{http_code}' -K - "$url" || echo 000)
  case "$code" in
    200) echo "$name：Key 有效（HTTP 200）";;
    401|403) echo "$name：Key 未被接受（HTTP $code），请重新运行本脚本";;
    *) echo "$name：无法确认（HTTP $code，可能是网络问题）";;
  esac
}
check "Kimi" "https://api.moonshot.cn/v1/models" "$K"
check "DeepSeek" "https://api.deepseek.com/models" "$D"
unset K D OLDK OLDD
echo "完成。到期后工作台会拒绝读取，届时重新运行即可；提前清除请删除上面的密钥文件。"
