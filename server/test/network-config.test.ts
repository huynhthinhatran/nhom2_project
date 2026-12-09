import { describe, expect, it } from 'vitest'
import { getAllowedHostnames, getListenHost } from '../src/network-config.js'

// Security fix 1 (Lab 07): the server used to listen on every network interface with no login.
describe('getListenHost', () => {
  it('listens on 127.0.0.1 when HOST is not set', () => {
    expect(getListenHost({})).toBe('127.0.0.1')
    expect(getListenHost({ HOST: '  ' })).toBe('127.0.0.1')
  })

  it('uses HOST when it is set (deployment only)', () => {
    expect(getListenHost({ HOST: '0.0.0.0' })).toBe('0.0.0.0')
  })
})

describe('getAllowedHostnames', () => {
  it('allows only local names by default', () => {
    expect([...getAllowedHostnames({})].sort()).toEqual(['127.0.0.1', 'localhost', '[::1]'].sort())
  })

  it('adds names from ALLOWED_HOSTS', () => {
    const names = getAllowedHostnames({ ALLOWED_HOSTS: ' Recipes.Example.com , ,api.example.com' })
    expect(names.has('recipes.example.com')).toBe(true)
    expect(names.has('api.example.com')).toBe(true)
    expect(names.has('')).toBe(false)
  })
})
