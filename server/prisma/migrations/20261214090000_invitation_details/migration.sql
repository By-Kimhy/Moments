-- AlterTable: the fuller invitation (parents, the couple, their story, texts, contacts, video).
ALTER TABLE "Event" ADD COLUMN     "invitation" JSONB NOT NULL DEFAULT '{}';
