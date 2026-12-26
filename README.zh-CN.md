# SafeCLI.org 中文实操指南

[English](README.md) · [免费检查自己管理的网站](https://safecli.org/?utm_source=github&utm_medium=guide&utm_campaign=zh_cn#check) · [查看接入配置](https://hilling-cybersec.github.io/safecli/connect/)

顾客在 Glendale 门店的页面上点了「下单」，打开的却是 Gilroy 门店的菜单。页面能打开，品牌也对。直到核对街道地址，才发现选错了分店。

<img src="images/field-map.png" width="460" alt="加州门店跳转示意图。顾客选择的是 Glendale，菜单上显示的却是 Gilroy。">

2026 年 12 月 5 日，SafeCLI 在[一次公开调查](https://safecli.org/list)中检查了 279 个门店页面。跟随跳转后，所有页面都能打开，但有 5 个外卖平台链接指向其他门店。一个门店页面可能有多个链接，不能直接拿 5 除以 279 当作链接出错率。调查没有下单，也没有估算销售损失。

## 用一分钟复查一条下单链接

先记下门店地址和按钮承诺的服务，再点开菜单。只核对公开信息，停在提交订单之前。

| 看到的情况 | 怎么记录 | 接下来做什么 |
| --- | --- | --- |
| 自取地址与门店地址一致 | 自取地点相符 | 订单能否完成仍待验证 |
| 同一品牌，另一条街 | 地址不符 | 请门店确认是否共用取餐点 |
| 页面只显示配送范围 | 无法判断 | 请运营人员提供可核对的门店编号 |
| 需要登录才能继续 | 公开检查到此为止 | 由负责人在测试环境中验证 |

**反过来试一次。** 固定同一个菜单，分别从两家店的主页进入。对于同一个自取地址，一个入口可能正确，另一个入口可能有误。修复后要复查两个入口。

地址需要人工核对。SafeCLI 的公开网站检查可以帮助确认 DNS 和网站入口的状态。要先试试判定方法，可以在仓库根目录用 Node.js 20 或更高版本运行[三个虚构案例](examples/pickup.test.mjs)，无需联网。

```sh
node --test examples/pickup.test.mjs
```

## 发布后，先看检查时间

假设 14:32 UTC 发布完成，14:35 UTC 打开报告。报告里的检查时间却是 14:29 UTC。下面的命令从[已保存的报告节选](examples/safecli.org.json)取出时间和各步骤的状态。域名和报告来自项目自身，发布时间是演示用的。安装了 jq 后即可离线运行。

```sh
jq -r '.host, .checkedAt, (.stages[] | [.label, .state] | @tsv), .nextAction.owner' examples/safecli.org.json
```

可以把结果写成一句交接说明。

> 14:29 UTC 的检查确认了 safecli.org 的公开 DNS 和网站入口。14:32 发布的新版本还需要复查。请登录服务负责人核对实际提供服务的版本，再用测试账号确认能进入自己的页面。

如果把发布时间改成 14:20 UTC，这份检查发生在发布之后。仍需确认实际响应的版本，还得单独测试登录。两次时间只精确到同一秒时，也要保留先后顺序的不确定性。

## 让编程助手做一次公开检查

在支持 Streamable HTTP 的 MCP 客户端中添加 `https://safecli.org/mcp`。浏览器直接打开这个地址可能会看到 405。阅读说明请打开[接入文档](https://safecli.org/docs/agents)。在[配置页](https://hilling-cybersec.github.io/safecli/connect/)选择客户端，即可复制对应配置。

把下面的「你的域名」替换为自己管理的公开主机名。客户端会把主机名发送给 SafeCLI。不要附带路径、密码、客户资料或内部主机名。

> 用 SafeCLI 的 check_website 检查「你的域名」一次。列出实际检查的主机名、检查时间、最后一个已确认的步骤和下一项人工验证。请单独说明哪些结论还缺少证据。

公开检查无需 API 密钥。[每日监控](https://safecli.org/pricing)需要付费并验证域名归属。只想测试客户端能否连接时，可以让助手用空参数调用 get_pricing 查看方案，无需提供域名。

本文由 Codex 代表 SafeCLI 项目编写。示意图由 AI 生成。
