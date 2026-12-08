-- =============================================================================
-- Stamp stock movements when the row is written.
--
-- created_at defaulted to now(), the start time of the transaction. Concurrent
-- stock changes to one variant wait for each other's row lock, so a transaction
-- that started earlier could write its movement later, and the stock history
-- (sorted by created_at) listed those rows out of order. Stock levels were
-- always correct; only the order of near-simultaneous rows was affected.
--
-- clock_timestamp() is the time of the insert, which apply_stock_change()
-- performs after locking the variant row, so each variant's movements are
-- stamped in the order they were applied. Existing rows are unchanged.
-- =============================================================================

alter table public.stock_movements
  alter column created_at set default clock_timestamp();
