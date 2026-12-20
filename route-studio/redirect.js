// Keep old links to the download and editor sample sections working.
const target = new URL(document.getElementById("destination").href);
target.search = location.search;
target.hash = location.hash;
location.replace(target);
