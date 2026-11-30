-- Collapse historical daily likes into one active like per visitor and article.
-- Preserve unrelated historical counts; subtract only the duplicate rows removed.
WITH ranked AS (
  SELECT id, row_number() OVER (PARTITION BY post_id, visitor ORDER BY day, id) AS position
  FROM post_likes
), removed AS (
  DELETE FROM post_likes WHERE id IN (SELECT id FROM ranked WHERE position > 1)
  RETURNING post_id
), totals AS (
  SELECT post_id, count(*)::int AS amount FROM removed GROUP BY post_id
)
UPDATE posts SET like_count = greatest(0, posts.like_count - totals.amount)
FROM totals WHERE posts.id = totals.post_id;
--> statement-breakpoint
DROP INDEX "post_likes_visitor_day_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "post_likes_visitor_idx" ON "post_likes" USING btree ("post_id","visitor");
