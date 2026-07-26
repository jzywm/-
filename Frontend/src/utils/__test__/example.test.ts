import { describe, it, expect } from 'vitest'

describe('Vitest 基础测试', () => {
  it('测试框架运行正常', () => {
    expect(1 + 1).toBe(2)
  })

  it('字符串拼接正常', () => {
    expect('hello' + ' ' + 'vitest').toBe('hello vitest')
  })
})
