import admin from "firebase-admin";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env.local") });

if (!admin.apps.length) {
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });
}

const db = admin.firestore();
const ref = db.collection("landingPage").doc("main");

const snap = await ref.get();
const base = snap.data() || {};

console.log("\n=== landingPage/main (campos raíz) ===");
console.log("updatedAt:", base.updatedAt?.toDate?.() || base.updatedAt);
console.log("sectionsDraft count (array):", base.sectionsDraft?.length ?? 0);
console.log("sectionsPublished count (array):", base.sectionsPublished?.length ?? 0);

function printSectionImages(label, sections) {
  console.log(`\n--- ${label} ---`);
  if (!sections?.length) {
    console.log("(vacío)");
    return;
  }
  for (const s of sections) {
    const props = s.props || {};
    const itemImg = props.items?.[0]?.image || null;
    const img =
      props.image ||
      props.backgroundImage ||
      props.items?.find((i) => i?.image)?.image ||
      s.image ||
      null;
    console.log({
      id: s.id,
      type: s.type,
      "props.image": props.image || null,
      "items[0].image": itemImg,
      resolved: img ? String(img).slice(0, 90) + "..." : null,
    });
  }
}

printSectionImages("sectionsDraft (array en doc main)", base.sectionsDraft);
printSectionImages("sectionsPublished (array en doc main)", base.sectionsPublished);

for (const col of ["sectionsDraft", "sectionsPublished"]) {
  const colSnap = await ref.collection(col).get();
  const fromCol = colSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  printSectionImages(`subcolección ${col}`, fromCol);
}

process.exit(0);
