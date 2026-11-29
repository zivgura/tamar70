import { describe, expect, it } from 'vitest'
import { makeExcerpt, toPublicStory } from './stories.js'
import { STORY_VIEW } from './visibility.js'

describe('makeExcerpt', () => {
  it('takes the first sentence', () => {
    expect(makeExcerpt('זה היה בקיץ 1975. ואז הכול השתנה.')).toBe('זה היה בקיץ 1975.')
  })

  it('collapses whitespace and line breaks', () => {
    expect(makeExcerpt('  שורה ראשונה\n\nשורה שנייה')).toBe('שורה ראשונה שורה שנייה')
  })

  it('cuts a long sentence after a few words', () => {
    expect(makeExcerpt('זה היה בקיץ של שנת אלף תשע מאות שבעים וחמש כשיצאנו לטיול.')).toBe(
      'זה היה בקיץ של שנת אלף תשע…',
    )
  })

  it('keeps a short first sentence whole', () => {
    expect(makeExcerpt('סיפור קצר מאוד, ממש.')).toBe('סיפור קצר מאוד, ממש.')
  })

  it('never goes past the length guard, even for one huge word', () => {
    const excerpt = makeExcerpt('א'.repeat(300))
    expect(excerpt.length).toBeLessThanOrEqual(61)
    expect(excerpt.endsWith('…')).toBe(true)
  })

  it('returns empty for no content', () => {
    expect(makeExcerpt('')).toBe('')
    expect(makeExcerpt(undefined)).toBe('')
  })
})

describe('toPublicStory', () => {
  const story = {
    id: 'st_1',
    title: 'T',
    excerpt: 'E',
    content: 'secret full text',
    edit_token_hash: 'h',
    admin_notes: 'n',
  }

  it('never includes content in a teaser', () => {
    const teaser = toPublicStory(story, STORY_VIEW.TEASER)
    expect(teaser).toMatchObject({ id: 'st_1', view: 'teaser', excerpt: 'E' })
    expect(teaser).not.toHaveProperty('content')
  })

  it('never includes private fields', () => {
    const full = toPublicStory(story, STORY_VIEW.FULL)
    expect(full.content).toBe('secret full text')
    for (const f of ['edit_token_hash', 'admin_notes']) {
      expect(full).not.toHaveProperty(f)
    }
  })

  it('returns null when the story must not be shown', () => {
    expect(toPublicStory(story, STORY_VIEW.NONE)).toBeNull()
  })
})
