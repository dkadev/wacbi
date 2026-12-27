// Windowed reads of a chat's embedded messages array, addressed by absolute
// message index. `before` is the exclusive upper bound (default: end of the
// array); the window is the up-to-`limit` messages ending just below it.
// Mirrors the lenient param parsing in api/controllers/index.js (pageNumber/pageSize):
// numeric strings are accepted, invalid values fall back to defaults.
const DEFAULT_LIMIT = 100;
const MAX_LIMIT = 200;

function toIndex(value, fallback) {
    if (value === undefined || value === null || value === "") {
        return fallback;
    }
    const parsed = typeof value === "number" ? value : Number(String(value).trim());
    return Number.isInteger(parsed) ? parsed : fallback;
}

// Reference math for the window: given the total and optional before/limit,
// returns the half-open absolute index range [position, position + count)
// and whether older messages exist below it. Kept as the tested source of
// truth for the semantics that messageWindowStages implements in the pipeline.
function messageWindowBounds(total, before, limit) {
    const safeTotal = Math.max(0, toIndex(total, 0));
    const upper = Math.min(Math.max(toIndex(before, safeTotal), 0), safeTotal);
    const size = Math.min(MAX_LIMIT, Math.max(1, toIndex(limit, DEFAULT_LIMIT)));
    const count = Math.min(size, upper);
    const position = upper - count;
    return { position, count, hasMore: position > 0 };
}

// Builds the aggregation stages that compute the window in one round trip:
// the total comes from `$size` inside the pipeline (authoritative even when
// the stored totalMessages metadata is stale), so position/count must be
// computed as staged fields before the final `$slice` projection.
function messageWindowStages(before, limit) {
    const size = Math.min(MAX_LIMIT, Math.max(1, toIndex(limit, DEFAULT_LIMIT)));
    const upperExpr = toIndex(before, null) === null
        ? "$_total"
        : { $min: [{ $max: [toIndex(before, null), 0] }, "$_total"] };
    return [
        { $addFields: { _total: { $size: { $ifNull: ["$messages", []] } } } },
        { $addFields: { _upper: upperExpr } },
        { $addFields: { _position: { $max: [{ $subtract: ["$_upper", size] }, 0] } } },
        { $addFields: { _count: { $subtract: ["$_upper", "$_position"] } } },
        {
            $project: {
                _id: 0,
                chatName: 1,
                totalAttachments: 1,
                totalMessages: "$_total",
                position: "$_position",
                window: { $slice: ["$messages", "$_position", "$_count"] },
            },
        },
    ];
}

module.exports = { messageWindowBounds, messageWindowStages, DEFAULT_LIMIT, MAX_LIMIT };
