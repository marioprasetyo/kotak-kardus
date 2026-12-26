// Asking for an object that does not exist must say which one, or nobody finds the mistake.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { part } from '../src/core/models.js'

test('a missing object is named', () => assert.throws(() => part('unicorn'), /No model named unicorn/))
