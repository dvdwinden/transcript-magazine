// Changes on every build, so the stylesheet URL changes with each deploy and
// browsers never pair a new page with an old, cached stylesheet.
module.exports = { version: Date.now().toString(36) };
