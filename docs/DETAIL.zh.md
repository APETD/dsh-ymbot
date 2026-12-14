![企业微信群消息与一条待发送的消息，旁边是确认标记](preview.svg)

**猿媒BOT 工作台**把企业微信客户群接进 DSH：翻消息、发消息、预约发送、登记到期提醒。

- 工具走猿媒BOT 的 MCP 通道；插件本身不存令牌，令牌只放在 DSH 凭据里。
- 凡是真会把消息发进群的动作用之前，都会先弹一次确认。
- 第一次用：在凭据里配好 `YUANMEI_MCP_TOKEN`，然后新开一个会话。

完整的用法、限制和接口说明见 [README](https://github.com/APETD/dsh-ymbot#readme)。
