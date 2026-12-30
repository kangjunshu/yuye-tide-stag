import "./studio.css";
import { openStudio } from "./studio";
openStudio().catch((e) => {
  console.error(e);
  document.body.innerHTML =
    '<button onclick="location.reload()" style="margin:20vh auto;display:block">瓷鹿未能载入，点此重试</button>';
});
