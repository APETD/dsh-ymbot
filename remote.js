// 客户端侧的 Remote 描述：告诉网关“ymbot 命名空间下有哪些方法”，并给出调用实现。
// 手写的，方法只有 listRobots；参数为空，所以不需要编解码器。
const descriptor = {
  id: '@apetd/dsh-ymbot#ymbot/listRobots',
  service: 'ymbot',
  namespace: 'ymbot',
  method: 'listRobots',
  description: '列出这个工作空间连接着的机器人。',
  invocation: { kind: 'direct' },
  parameters: [],
  invoke(remote) {
    const receiver = Reflect.get(remote, 'ymbot')
    const call = Reflect.get(receiver, 'listRobots')
    return call.apply(receiver, [])
  },
}

export default {
  package: '@apetd/dsh-ymbot',
  descriptors: [descriptor],
  methods: {
    'ymbot/listRobots': {
      invoke(remote) {
        const receiver = Reflect.get(remote, 'ymbot')
        const call = Reflect.get(receiver, 'listRobots')
        return call.apply(receiver, [])
      },
    },
  },
}
