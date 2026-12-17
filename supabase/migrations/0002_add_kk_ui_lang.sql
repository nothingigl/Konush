-- =============================================================================
-- Migration: 0002_add_kk_ui_lang.sql
-- Project:   Konuş! — Free Turkish & English PWA
-- Purpose:   Allow Kazakh ('kk') alongside Russian ('ru') in public.profiles.ui_lang.
-- =============================================================================

alter table public.profiles
  drop constraint if exists profiles_ui_lang_check;

alter table public.profiles
  add constraint profiles_ui_lang_check
  check (ui_lang in ('ru', 'kk'));

comment on column public.profiles.ui_lang is 'Preferred UI and instruction language: ru (Russian) or kk (Kazakh).';
