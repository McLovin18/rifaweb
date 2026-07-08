import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

import { adminAuth } from "../../../lib/firebase-admin";
import {

  getLandingByVersionServer,

  patchLandingSectionImageServer,

  publishLandingServer,

  saveLandingSectionsServer,

} from "../../../lib/landing-db-server";



async function verifyAdmin(req: NextRequest) {

  const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (bearer) {

    try {

      const decoded = await adminAuth.verifyIdToken(bearer);

      if (decoded.admin === true) return decoded;

    } catch {

      // Intentar cookie de sesión

    }

  }



  const session = req.cookies.get("session")?.value;

  if (session) {

    try {

      const decoded = await adminAuth.verifySessionCookie(session, true);

      if (decoded.admin === true) return decoded;

    } catch {

      return null;

    }

  }



  return null;

}



export async function GET(req: NextRequest) {

  try {

    const adminUser = await verifyAdmin(req);

    if (!adminUser) {

      return NextResponse.json(

        {

          error:

            "No autorizado. Tu usuario debe tener permisos de admin en Firebase.",

        },

        { status: 403 }

      );

    }



    const version =

      req.nextUrl.searchParams.get("version") === "published"

        ? "published"

        : "draft";

    const landing = await getLandingByVersionServer(version);

    return NextResponse.json(landing);

  } catch (error: any) {

    console.error("[api/admin/landing] GET Error:", error);

    return NextResponse.json(

      { error: error?.message || "Error leyendo landing" },

      { status: 500 }

    );

  }

}



export async function POST(req: NextRequest) {

  try {

    const adminUser = await verifyAdmin(req);

    if (!adminUser) {

      return NextResponse.json(

        {

          error:

            "No autorizado. Tu usuario debe tener permisos de admin en Firebase. " +

            "Ejecuta node scripts/set-admin.js tu@email.com y vuelve a iniciar sesión.",

        },

        { status: 403 }

      );

    }



    const body = await req.json();

    const { action, sections, version } = body;



    if (action === "save") {

      const result = await saveLandingSectionsServer(

        sections || [],

        version === "published" ? "published" : "draft"

      );

      return NextResponse.json(result);

    }



    if (action === "publish") {

      const result = await publishLandingServer(sections);

      return NextResponse.json(result);

    }



    if (action === "patch-image") {

      const {

        sectionId,

        imageUrl,

        itemIndex,

        fieldName,

        sectionFallback,

        allSections,

      } = body;



      if (!sectionId || !imageUrl) {

        return NextResponse.json(

          { error: "sectionId e imageUrl son requeridos" },

          { status: 400 }

        );

      }



      const result = await patchLandingSectionImageServer(sectionId, imageUrl, {

        itemIndex,

        fieldName,

        sectionFallback,

        allSections,

        version: version === "published" ? "published" : "draft",

      });

      return NextResponse.json(result);

    }



    return NextResponse.json({ error: "Acción inválida" }, { status: 400 });

  } catch (error: any) {

    console.error("[api/admin/landing] POST Error:", error);

    return NextResponse.json(

      { error: error?.message || "Error interno al guardar landing" },

      { status: 500 }

    );

  }

}

