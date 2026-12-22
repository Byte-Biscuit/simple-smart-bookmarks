import { createContext } from "react"
import { createFromIconfontCN } from "@ant-design/icons"
import "../style/iconfont/iconfont.js"
import { Storage } from "@plasmohq/storage"
import * as cheerio from "cheerio"
import type {
    BookmarkInspection,
    BookmarkListHeader,
    BookmarkTreeNode,
    FrequentlyVisitedWebsite
} from "~util/types"

/**
 * Using IconFont
 */
export const LocalIcon = createFromIconfontCN({
    scriptUrl: ""
})

/**
 * Get the favicon icon information by Url
 * @param url
 */
export const getDefaultFaviconFromUrl = (url: string) => {
    try {
        return new URL(url).origin + "/favicon.ico"
    } catch (err) {}
    return ""
}

/**
 * Get favicon
 * @param content
 * @param url
 */
const getFavicon = (content: string, url: string) => {
    try {
        // Full http(s) path
        if (/^https?:.*/gm.test(content)) {
            return content
        }
        // Missing protocol
        if (/^\/\/.*/gm.test(content)) {
            return new URL(url).protocol + content
        }
        // Absolute path
        if (/^\/.*/gm.test(content)) {
            return new URL(url).origin + content
        }
        // Reletive path
        return new URL(url).origin + "/" + content
    } catch (err) {
        console.error("Error resolving favicon URL:", err)
    }
    // default
    return getDefaultFaviconFromUrl(url)
}

/**
 * Cache
 */
const syncStorage = new Storage({
    area: "sync"
})
const storage = new Storage({
    area: "local"
})
export const getSyncCache = async (key: string) => {
    return await syncStorage.get(key)
}
export const getCache = async (key: string) => {
    return await storage.get(key)
}
export const setSyncCache = async (key: string, value: any) => {
    await syncStorage.set(key, value)
}
export const setCache = async (key: string, value: any) => {
    await storage.set(key, value)
}
export const removeSyncCache = async (key: string) => {
    return await syncStorage.remove(key)
}
export const removeCache = async (key: string) => {
    return await storage.remove(key)
}
export const clearSyncCache = async () => {
    return await syncStorage.clear()
}
export const clearCache = async () => {
    return await storage.clear()
}

export const websiteInspect = async (url: string): Promise<any> => {
    let status: number
    let favicon = getDefaultFaviconFromUrl(url)
    let title = ""
    let keywords = ""
    let description = ""
    let response: Response = null
    try {
        response = await fetch(url, { method: "GET" })
    } catch (err) {
        console.error("Initial fetch error:", err)
        try {
            response = await fetch(url, { mode: "no-cors", method: "GET" })
        } catch (corsErr) {
            console.error("No-cors fetch error:", corsErr)
        }
    }
    if (!response?.ok) {
        // @ts-ignore
        return {
            url,
            title,
            keywords,
            description,
            status: response ? response.status : 500,
            favicon
        }
    }
    status = response.status
    if (response.ok) {
        let content = await response.text()
        let $ = cheerio.load(content)
        title = $("title").text()
        keywords = $("meta[name='keywords']").attr("content")
        description = $("meta[name='description']").attr("content")
        let faviconContent =
            $("link[rel='icon']").attr("href") ||
            $("link[rel='shortcut icon']").attr("href")
        if (faviconContent) {
            favicon = getFavicon(faviconContent, url)
        }
    }

    // @ts-ignore
    return {
        url,
        title,
        keywords,
        description,
        status,
        favicon
    }
}

export const bookmarkInspect = async (
    url: string
): Promise<BookmarkInspection> => {
    let inspectContent = await websiteInspect(url)
    return {
        ...inspectContent
    }
}

/**
 * Common constants
 */
export const Constants = {
    SORT_DESC: "desc",
    SORT_ASC: "asc",
    DEFAULT_RECENT_BOOKMARK_NUMBER: 30,
    CACHE_KEY_FREQUENTLY_VISITED_WEBSITE: "frequently-visited-website",
    CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX: "fvw-index",
    CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_ITEM_PREFIX: "fvw-item-",
    DEFAULT_SEARCH_ENGINES: [
        { name: "bing", url: "https://www.bing.com/search?q=", default: "0" },
        { name: "baidu", url: "https://www.baidu.com/s?wd=", default: "0" },
        {
            name: "google",
            url: "https://www.google.com/search?q=",
            default: "1"
        }
    ],
    CACHE_KEY_SEARCH_ENGINES: "search-engines",
    CACHE_KEY_DEFAULT_SEARCH_ENGINE: "default-search-engine",
    CACHE_KEY_SEARCH_DIALOG_SHOW: "search-dialog-show",
    FREQUENTLY_VISITED_WEBSITE_CONTAINER: {
        elementWidth: 80,
        elementHeight: 80,
        elementMarginX: 8
    }
}

const _bookmarkSortedDesc = (o1: BookmarkTreeNode, o2: BookmarkTreeNode) => {
    if (o1.dateAdded > o2.dateAdded) {
        return -1
    }
    if (o1.dateAdded < o2.dateAdded) {
        return 1
    }
    return 0
}
const _bookmarkSortedAsc = (o1: BookmarkTreeNode, o2: BookmarkTreeNode) => {
    if (o1.dateAdded > o2.dateAdded) {
        return 1
    }
    if (o1.dateAdded < o2.dateAdded) {
        return -1
    }
    return 0
}
/**
 * Get the child node information of the specified node
 * @param id
 * @param sort
 */
export const getBookmarkChildren = async (id: string, sort: string) => {
    let res = (await chrome.bookmarks.getChildren(id)) as BookmarkTreeNode[]
    sort === Constants.SORT_ASC
        ? res.sort(_bookmarkSortedAsc)
        : res.sort(_bookmarkSortedDesc)
    return res
}

/**
 * Bookmarks NewTab Context
 */
export const NewtabContext = createContext<{
    bookmarkListHeaders: BookmarkListHeader[]
    setBookmarkListHeaders: (headers: BookmarkListHeader[]) => void
    bookmarkList: BookmarkTreeNode[]
    setBookmarkList: (bookmarkList: BookmarkTreeNode[]) => void
    frequentlyVisitedWebsites: {
        first: FrequentlyVisitedWebsite[]
        other: FrequentlyVisitedWebsite[]
    }
    setFrequentlyVisitedWebsites: ({
        first,
        other
    }: {
        first: FrequentlyVisitedWebsite[]
        other: FrequentlyVisitedWebsite[]
    }) => void
    frequentlyVisitedWebsiteContainerWidth: number
    setFrequentlyVisitedWebsiteContainerWidth: (width: number) => void
    bookmarkNum: number
    setBookmarkNum: (num: number) => void
} | null>(null)

/**
 * Bookmarks Search
 */
export const bookmarkSearch = (keyword: string) => {
    return chrome.bookmarks.search({ query: keyword })
}

/**
 * Counting bookmarks
 * @returns
 */
export const countBookmarks = (): Promise<number> => {
    return new Promise((resolve, reject) => {
        chrome.bookmarks.getTree((bookmarks) => {
            if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message))
                return
            }
            const count = countBookmarksRecursively(bookmarks)
            resolve(count)
        })
    })
}

const countBookmarksRecursively = (
    bookmarkNodes: chrome.bookmarks.BookmarkTreeNode[]
): number => {
    let count = 0
    for (const node of bookmarkNodes) {
        if (node.url) {
            count++
        }
        if (node.children) {
            count += countBookmarksRecursively(node.children)
        }
    }
    return count
}

const MAX_FAVICON_DATA_URI_LENGTH = 2048
const MAX_WEBSITE_TITLE_LENGTH = 200

const getFrequentlyVisitedWebsiteItemKey = (id: string) =>
    `${Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_ITEM_PREFIX}${id}`

const sanitizeFrequentlyVisitedWebsite = (
    website: FrequentlyVisitedWebsite
): FrequentlyVisitedWebsite => {
    const favicon =
        typeof website.favicon === "string" &&
        website.favicon.startsWith("data:") &&
        website.favicon.length > MAX_FAVICON_DATA_URI_LENGTH
            ? getDefaultFaviconFromUrl(website.url)
            : website.favicon
    const title =
        typeof website.title === "string" &&
        website.title.length > MAX_WEBSITE_TITLE_LENGTH
            ? website.title.slice(0, MAX_WEBSITE_TITLE_LENGTH)
            : website.title
    return {
        ...website,
        favicon,
        title
    }
}

let frequentlyVisitedWebsiteMigrationPromise: Promise<void> | null = null

/**
 * Migrate frequently visited websites from single legacy sync key to index + per-item keys.
 * Also removes any stale legacy key left in local storage.
 */
export const migrateFrequentlyVisitedWebsites = async (): Promise<void> => {
    if (frequentlyVisitedWebsiteMigrationPromise != null) {
        return frequentlyVisitedWebsiteMigrationPromise
    }
    frequentlyVisitedWebsiteMigrationPromise = (async () => {
        const legacyKey = Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE
        const legacy = await getSyncCache(legacyKey)
        if (legacy != null) {
            if (Array.isArray(legacy) && legacy.length > 0) {
                const rawIndex = await getSyncCache(
                    Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX
                )
                const mergedIds = Array.isArray(rawIndex)
                    ? [...(rawIndex as string[])]
                    : []
                const existingIds = new Set<string>(mergedIds)
                let indexDirty = false

                try {
                    for (const item of legacy as FrequentlyVisitedWebsite[]) {
                        if (item == null) {
                            continue
                        }
                        const id =
                            item.id ||
                            hashCode(
                                (item.url || "") + Date.now() + Math.random()
                            )
                        if (existingIds.has(id)) {
                            continue
                        }
                        const sanitized = sanitizeFrequentlyVisitedWebsite({
                            ...item,
                            id
                        })
                        await setSyncCache(
                            getFrequentlyVisitedWebsiteItemKey(id),
                            sanitized
                        )
                        mergedIds.push(id)
                        existingIds.add(id)
                        indexDirty = true
                    }
                    if (indexDirty) {
                        await setSyncCache(
                            Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX,
                            mergedIds
                        )
                    }
                } catch (err) {
                    if (indexDirty) {
                        await setSyncCache(
                            Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX,
                            mergedIds
                        ).catch(() => {})
                    }
                    throw err
                }
            }
            await removeSyncCache(legacyKey)
        }
        await removeCache(legacyKey)
    })().catch((err) => {
        frequentlyVisitedWebsiteMigrationPromise = null
        throw err
    })
    return frequentlyVisitedWebsiteMigrationPromise
}

/**
 * Get all frequently visited websites using index + per-item keys.
 * Automatically repairs the index if any referenced item is missing or duplicated.
 */
export const getFrequentlyVisitedWebsites = async (): Promise<
    FrequentlyVisitedWebsite[]
> => {
    await migrateFrequentlyVisitedWebsites()
    const rawIndex = await getSyncCache(
        Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX
    )
    const index = Array.isArray(rawIndex) ? (rawIndex as string[]) : []
    if (index.length === 0) {
        return []
    }
    const results = await Promise.all(
        index.map(async (id) => ({
            id,
            item: (await getSyncCache(
                getFrequentlyVisitedWebsiteItemKey(id)
            )) as FrequentlyVisitedWebsite | undefined
        }))
    )
    const validItems: FrequentlyVisitedWebsite[] = []
    const validIds: string[] = []
    const seenIds = new Set<string>()
    let indexChanged = false
    for (const { id, item } of results) {
        if (item != null && !seenIds.has(id)) {
            seenIds.add(id)
            validItems.push(item)
            validIds.push(id)
        } else {
            indexChanged = true
        }
    }
    if (indexChanged) {
        await setSyncCache(
            Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX,
            validIds
        )
    }
    return validItems
}

/**
 * Add a frequently visited website in its own sync key and append its id to the index.
 * Rolls back the item key if updating the index fails.
 */
export const addFrequentlyVisitedWebsite = async (
    website: FrequentlyVisitedWebsite
): Promise<void> => {
    await migrateFrequentlyVisitedWebsites()
    const sanitized = sanitizeFrequentlyVisitedWebsite(website)
    const itemKey = getFrequentlyVisitedWebsiteItemKey(sanitized.id)
    const rawIndex = await getSyncCache(
        Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX
    )
    const index = Array.isArray(rawIndex) ? [...(rawIndex as string[])] : []

    await setSyncCache(itemKey, sanitized)
    try {
        if (!index.includes(sanitized.id)) {
            index.push(sanitized.id)
        }
        await setSyncCache(
            Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX,
            index
        )
    } catch (err) {
        await removeSyncCache(itemKey).catch(() => {})
        throw err
    }
}

/**
 * Remove a frequently visited website item key and update the index.
 */
export const removeFrequentlyVisitedWebsite = async (
    id: string
): Promise<void> => {
    await migrateFrequentlyVisitedWebsites()
    const rawIndex = await getSyncCache(
        Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX
    )
    const index = Array.isArray(rawIndex)
        ? (rawIndex as string[]).filter((itemId) => itemId !== id)
        : []
    await removeSyncCache(getFrequentlyVisitedWebsiteItemKey(id))
    await setSyncCache(
        Constants.CACHE_KEY_FREQUENTLY_VISITED_WEBSITE_INDEX,
        index
    )
}

/**
 * After add or remove frequently visited website,relayout websites view
 * @param containerWidth
 */
export const resetFrequentlyVisitedWebsiteLayout = async (
    containerWidth: number
) => {
    let _limit = Math.trunc(
        containerWidth /
            Constants.FREQUENTLY_VISITED_WEBSITE_CONTAINER.elementWidth
    )
    let limit =
        _limit -
        Math.round(
            (Constants.FREQUENTLY_VISITED_WEBSITE_CONTAINER.elementMarginX *
                2 *
                _limit) /
                Constants.FREQUENTLY_VISITED_WEBSITE_CONTAINER.elementWidth
        )
    let _websites = await getFrequentlyVisitedWebsites()
    // sorted by ranking and createTime
    _websites.sort((a, b) => {
        if (a.ranking > b.ranking) {
            return -1
        } else if (a.ranking < b.ranking) {
            return 1
        }
        if (a.createTime > b.createTime) {
            return -1
        }
        return 1
    })
    if (_websites?.length > limit) {
        return {
            first: _websites.slice(0, limit),
            other: _websites.slice(limit)
        }
    }
    return {
        first: _websites,
        other: []
    }
}
/**
 * Update frequently visited website ranking
 * @param id
 */
export const updateFrequentlyVisitedWebsiteRanking = async (id: string) => {
    await migrateFrequentlyVisitedWebsites()
    const itemKey = getFrequentlyVisitedWebsiteItemKey(id)
    const item = (await getSyncCache(itemKey)) as
        | FrequentlyVisitedWebsite
        | undefined
    if (item == null) {
        return
    }
    const updated: FrequentlyVisitedWebsite = {
        ...item,
        ranking: (item.ranking ?? 0) + 1
    }
    await setSyncCache(itemKey, updated)
}

export const stringToBoolean = (str: string): boolean => {
    if (str == null) return false
    if (typeof str == "boolean") return str
    let cnt = str.trim().toLowerCase()
    return !(cnt === "0" || cnt == "false")
}

/**
 * Extended string hashCode
 * From: https://stackoverflow.com/
 */
export const hashCode = (cnt: string): string => {
    let hash = 0,
        i,
        chr
    if (cnt.length === 0) return "0"
    for (i = 0; i < cnt.length; i++) {
        chr = cnt.charCodeAt(i)
        hash = (hash << 5) - hash + chr
        // Convert to 32bit integer
        hash |= 0
    }
    return hash + ""
}
