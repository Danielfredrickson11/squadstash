// Checkpoint 7.5: AvatarCircle's new preset-avatar rendering branch.
// Deliberately does NOT touch initialsFromName - that function (and its
// 19 existing call sites) is untouched by this checkpoint.
import React from "react";
import { act, create } from "react-test-renderer";
import { Image, Text as RNText } from "react-native";

import { AvatarCircle } from "../AvatarCircle";
import { presetAvatarColor } from "../../../src/domain/avatar";

type Instance = { props: Record<string, unknown>; children: Instance[] };
type RootLike = { root: { findAllByType: (type: unknown) => Instance[]; children: Instance[] } };

function findAll(tree: ReturnType<typeof create>, type: unknown): Instance[] {
  return (tree as unknown as RootLike).root.findAllByType(type);
}

function render(props: React.ComponentProps<typeof AvatarCircle>) {
  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<AvatarCircle {...props} />);
  });
  return tree;
}

describe("AvatarCircle", () => {
  it("renders an Image for a real http(s) photoURL, unchanged from before", () => {
    const tree = render({ index: 0, label: "AB", photoURL: "https://example.com/a.png" });
    const images = findAll(tree, Image);
    expect(images.length).toBe(1);
    expect(images[0].props.source).toEqual({ uri: "https://example.com/a.png" });
  });

  it("renders plain initials text with no photoURL, unchanged from before", () => {
    const tree = render({ index: 0, label: "AB" });
    expect(findAll(tree, Image).length).toBe(0);
    const texts = findAll(tree, RNText).filter((t: Instance) => t.props.children === "AB");
    expect(texts.length).toBe(1);
  });

  it("renders a colored circle with initials (never an Image) for a preset avatar value", () => {
    const tree = render({ index: 0, label: "AB", photoURL: "preset:5" });
    expect(findAll(tree, Image).length).toBe(0);
    const texts = findAll(tree, RNText).filter((t: Instance) => t.props.children === "AB");
    expect(texts.length).toBe(1);
    expect((texts[0].props.style as { color: string }).color).toBe("#FFFFFF");

    const outerView = (tree as unknown as RootLike).root.children[0];
    expect((outerView.props.style as { backgroundColor: string }).backgroundColor).toBe(
      presetAvatarColor("5")
    );
  });

  it("treats an unrecognized preset id as a plain initials fallback, never a broken Image", () => {
    const tree = render({ index: 0, label: "AB", photoURL: "preset:999" });
    expect(findAll(tree, Image).length).toBe(0);
  });
});
