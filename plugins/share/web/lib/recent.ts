"use client";

import { readStore, writeStore } from "@/lib/storage";
import type { Share } from './api'

export interface RecentShare {
  id: string
  title: string
  kind: Share['kind']
  url: string
  created_at: number
  delete_token: string
}

const KEY = 'share.recent'
const LIMIT = 20

export function loadRecent(): RecentShare[] {
  const parsed = readStore<RecentShare[]>(KEY, [])
  return Array.isArray(parsed) ? parsed : []
}

export function remember(share: Share): RecentShare[] {
  if (!share.delete_token) return loadRecent()
  const entry: RecentShare = {
    id: share.id,
    title: share.title,
    kind: share.kind,
    url: share.url,
    created_at: share.created_at,
    delete_token: share.delete_token,
  }
  const next = [entry, ...loadRecent().filter((item) => item.id !== share.id)].slice(0, LIMIT)
  writeStore(KEY, next)
  return next
}

export function forget(id: string): RecentShare[] {
  const next = loadRecent().filter((item) => item.id !== id)
  writeStore(KEY, next)
  return next
}

export function findRecent(id: string): RecentShare | undefined {
  return loadRecent().find((item) => item.id === id)
}
