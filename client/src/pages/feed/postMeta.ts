import type { FeedFilter, PostTag } from '#/types/api'

export type PostTagMeta = {
  value: PostTag
  label: string
  placeholder: string
  badgeClass: string
}

export const POST_TAGS: Record<PostTag, PostTagMeta> = {
  note: {
    value: 'note',
    label: 'Note',
    placeholder: 'Share a note, a formula or a tip with your class',
    badgeClass: 'bg-paper text-ink-2',
  },
  question: {
    value: 'question',
    label: 'Question',
    placeholder: 'Ask your class a question',
    badgeClass: 'bg-ink text-white',
  },
  resource: {
    value: 'resource',
    label: 'Resource',
    placeholder: 'Share a helpful link, past question or summary',
    badgeClass: 'bg-paper text-ink-2',
  },
  announcement: {
    value: 'announcement',
    label: 'Announcement',
    placeholder: 'Post a class announcement (exam dates, live sessions…)',
    badgeClass: 'bg-ink text-hl',
  },
}

export const availablePostTags = (canAnnounce: boolean): ReadonlyArray<PostTagMeta> =>
  canAnnounce
    ? [POST_TAGS.note, POST_TAGS.question, POST_TAGS.resource, POST_TAGS.announcement]
    : [POST_TAGS.note, POST_TAGS.question, POST_TAGS.resource]

export const FEED_FILTERS: ReadonlyArray<{ value: FeedFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'notes', label: 'Notes' },
  { value: 'questions', label: 'Questions' },
  { value: 'resources', label: 'Resources' },
  { value: 'wins', label: 'Wins' },
]

export const isFeedFilter = (value: unknown): value is FeedFilter => FEED_FILTERS.some((f) => f.value === value)
