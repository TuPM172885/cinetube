import { describe, expect, it } from "vitest";
import { parseSourceInput, SourceInputError } from "@/lib/youtube/source-input";

const CH = "UCz75RVbH8q2jdBJ4SnwuZZQ";
const PL = "PLa1F2ddGya_-UvuAqHAksYnB0qL9yWDO6";

describe("parseSourceInput", () => {
  it.each([
    [CH, { kind: "channel", channelId: CH }],
    [`https://www.youtube.com/channel/${CH}`, { kind: "channel", channelId: CH }],
    [`youtube.com/channel/${CH}/videos`, { kind: "channel", channelId: CH }],
    ["@BlenderStudio", { kind: "handle", handle: "BlenderStudio" }],
    ["https://www.youtube.com/@BlenderStudio/featured", { kind: "handle", handle: "BlenderStudio" }],
    ["https://m.youtube.com/@blender.studio", { kind: "handle", handle: "blender.studio" }],
    ["https://www.youtube.com/user/BlenderFoundation", { kind: "username", username: "BlenderFoundation" }],
    [PL, { kind: "playlist", playlistId: PL }],
    [`https://www.youtube.com/playlist?list=${PL}`, { kind: "playlist", playlistId: PL }],
    [`https://www.youtube.com/watch?v=YE7VzlLtp-4&list=${PL}`, { kind: "playlist", playlistId: PL }],
    ["https://www.youtube.com/watch?v=YE7VzlLtp-4", { kind: "video", videoId: "YE7VzlLtp-4" }],
    ["https://youtu.be/YE7VzlLtp-4?t=10", { kind: "video", videoId: "YE7VzlLtp-4" }],
    ["  UUz75RVbH8q2jdBJ4SnwuZZQ  ", { kind: "playlist", playlistId: "UUz75RVbH8q2jdBJ4SnwuZZQ" }],
  ])("%s", (input, expected) => {
    expect(parseSourceInput(input)).toEqual(expected);
  });

  it.each([
    "",
    "   ",
    "hello world",
    "https://vimeo.com/123456",
    "https://www.youtube.com/c/BlenderFoundation",
    "https://www.youtube.com/channel/notachannel",
    "https://www.youtube.com/feed/trending",
    "@a",
  ])("rejects %j with a readable error", (input) => {
    expect(() => parseSourceInput(input)).toThrow(SourceInputError);
  });

  it("explains why /c/ URLs are unsupported", () => {
    expect(() => parseSourceInput("https://www.youtube.com/c/Foo")).toThrow(/@handle/);
  });
});
