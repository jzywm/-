import { describe, it, expect } from 'vitest'

describe('Vitest 基础测试（后端）', () => {
  it('测试框架运行正常', () => {
    expect(1 + 1).toBe(2)
  })

  it('对象合并正常', () => {
    const a = { foo: 1 }
    const b = { bar: 2 }
    expect({ ...a, ...b }).toEqual({ foo: 1, bar: 2 })
  })
})
