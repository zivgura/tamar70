import { STORY_VIEW } from './visibility.js'

// A teaser gives only a taste: a few words of the story's first sentence.
const EXCERPT_WORDS = 7
// A guard for text with no spaces or very long words.
const EXCERPT_MAX = 60

/**
 * The teaser shown in collecting mode: the first sentence (or line), cut after a few words.
 * Admins can edit it afterwards if it still gives away too much.
 */
export function makeExcerpt(content) {
  const text = String(content ?? '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return ''
  const match = text.match(/^.+?[.!?…](?=\s|$)/)
  const sentence = match ? match[0] : text
  const words = sentence.split(' ')
  let cut = words.slice(0, EXCERPT_WORDS).join(' ')
  if (words.length <= EXCERPT_WORDS && sentence.length <= EXCERPT_MAX) return sentence
  if (cut.length > EXCERPT_MAX) {
    cut = cut.slice(0, EXCERPT_MAX)
    const lastSpace = cut.lastIndexOf(' ')
    if (lastSpace > EXCERPT_MAX / 2) cut = cut.slice(0, lastSpace)
  }
  return `${cut.replace(/[\s.,;:!?…]+$/, '')}…`
}

const TEASER_FIELDS = [
  'id',
  'kind',
  'title',
  'excerpt',
  'author_name',
  'author_relation',
  'category_id',
  'media_count',
  'created_at',
]

const FULL_FIELDS = [
  ...TEASER_FIELDS,
  'content',
  'decade',
  'year_approx',
  'places',
  'people',
  'tags',
  'featured',
  'updated_at',
]

/**
 * Only the fields the public may see for the given view. Anything not listed here
 * (content in collecting mode, edit token hashes, admin notes) never leaves the server.
 */
export function toPublicStory(story, view) {
  const fields =
    view === STORY_VIEW.FULL ? FULL_FIELDS : view === STORY_VIEW.TEASER ? TEASER_FIELDS : null
  if (!fields) return null
  const out = { view }
  for (const f of fields) out[f] = story[f]
  return out
}

/**
 * A Drive photo's public image address at a given width. Works once the file is shared
 * "anyone with the link" (done at the reveal); Drive renders HEIC as JPEG.
 */
export function photoUrl(driveFileId, width = 1600) {
  return `https://lh3.googleusercontent.com/d/${driveFileId}=w${width}`
}

/** A shared photo as the public sees it. */
export function toPublicPhoto(media) {
  return {
    id: media.id,
    url: photoUrl(media.drive_file_id, 1600),
    thumb: photoUrl(media.drive_file_id, 600),
    caption: media.caption || '',
    year_approx: media.year_approx ?? null,
    people: media.people ?? [],
    place: media.place || '',
  }
}
