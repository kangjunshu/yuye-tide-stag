import "./studio.css";
import { openStudio } from "./studio";
(new URLSearchParams(location.search).has("jade")
  ? import("./jade").then((m) => m.jade())
  : new URLSearchParams(location.search).has("kiln")
    ? import("./kiln").then((m) => m.kiln())
    : openStudio()
).catch((e) => {
  console.error(e);
  document.body.innerHTML =
    '<button onclick="location.reload()" style="margin:20vh auto;display:block">瓷鹿未能载入，点此重试</button>';
});
