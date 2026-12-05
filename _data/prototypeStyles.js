// Local-only UI exploration. Normal builds contain no prototype markup or scripts.
export default function () { return { enabled: process.env.ELEVENTY_STYLE_PROTOTYPE === "1" }; }
