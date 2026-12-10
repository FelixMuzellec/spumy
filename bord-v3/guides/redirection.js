// Ancienne adresse <guide>.html#<ancre> → application V3, position proposée au pôle du guide (à confirmer).
(function () { var g = document.currentScript.getAttribute("data-guide"); location.replace("../index.html#guide=" + encodeURIComponent(g) + "&ancre=" + encodeURIComponent(location.hash.slice(1))); })();
