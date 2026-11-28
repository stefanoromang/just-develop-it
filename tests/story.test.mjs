import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'

test('app and repository share the three-step founder story and model-access boundaries', async () => {
  const story = await fs.readFile(new URL('../src/Story.tsx', import.meta.url), 'utf8')
  const readme = (await fs.readFile(new URL('../README.md', import.meta.url), 'utf8')).replace(/\s+/g, ' ')
  assert.equal([...story.matchAll(/<li><h3>/g)].length, 3)
  for (const [, paragraph] of story.matchAll(/<p[^>]*>([^<]+)<\/p>/g)) assert.ok(readme.includes(paragraph), `README keeps the same story: ${paragraph}`)
  for (const heading of ['Give developers their focus back.', 'Let the work choose the model.', 'Make freedom part of the workflow.']) assert.ok(story.includes(heading) && readme.includes(heading))
  assert.match(story, /different models in separate conversations within the same project/)
  assert.match(story, /Model availability, API usage charges and limits depend on your CollectivIQ account/)
  assert.match(story, /Access is not unlimited/)
})
