import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { CONTENT_TYPES } from "./content.model";
import {
  applyDraftForm,
  buildCreatePayload,
  contentTypeRegistry,
  createDraftForm,
  createInitialDrafts,
  validateCreateDraft,
  validateDraftForm,
} from "./content-type-registry";

describe("contentTypeRegistry", () => {
  it("đăng ký đủ cả 7 loại nội dung với create + edit round-trip qua registry", () => {
    const drafts = createInitialDrafts();
    for (const type of CONTENT_TYPES) {
      assert.ok(contentTypeRegistry[type]);
      assert.ok(drafts[type]);
      assert.equal(
        contentTypeRegistry[type].createSchema.safeParse(drafts[type]).success,
        true
      );
      assert.equal(
        contentTypeRegistry[type].editSchema.safeParse({}).success,
        false
      );
    }

    const topicDraft = {
      ...drafts.GRAMMAR_TOPIC,
      name: "Thì hiện tại",
      slug: "present",
    };
    assert.equal(
      validateCreateDraft("GRAMMAR_TOPIC", topicDraft, {
        sourceId: "src-1",
        deckSenseIds: [],
      }),
      null
    );
    const payload = buildCreatePayload("GRAMMAR_TOPIC", topicDraft, {
      sourceId: "src-1",
      deckSenseIds: [],
    });
    assert.deepEqual(payload, {
      sourceIds: ["src-1"],
      data: {
        slug: "present",
        name: "Thì hiện tại",
        description: null,
        difficulty: "BASIC",
        sort_order: 1,
      },
    });

    const fallbackForm = createDraftForm("GRAMMAR_LESSON", {
      body: { blocks: [{ type: "table", rows: [["a"]] }] },
    });
    assert.equal(fallbackForm, null);

    const editable = createDraftForm("DECK", { title: "Deck A", level: "B1" });
    assert.ok(editable);
    assert.equal(validateDraftForm(editable, {}), null);
    assert.equal(applyDraftForm(editable, { title: "Old" }).title, "Deck A");
  });
});
