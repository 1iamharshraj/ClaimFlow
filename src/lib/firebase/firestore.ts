import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  getDocs,
  orderBy,
} from "firebase/firestore";
import { db } from "./config";
import type { Claim } from "@/lib/types";
import type { AnalyzeClaimOutput } from "@/ai/flows/analyze-claim-and-generate-json";

export async function saveClaim(
  ocrText: string,
  analysis: AnalyzeClaimOutput
) {
  try {
    const docRef = await addDoc(collection(db, "claims"), {
      ocrText,
      analysis,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding document: ", e);
    throw e;
  }
}

export async function getClaims(): Promise<Claim[]> {
  const claims: Claim[] = [];
  const q = query(
    collection(db, "claims"),
    orderBy("createdAt", "desc")
  );

  const querySnapshot = await getDocs(q);
  querySnapshot.forEach((doc) => {
    claims.push({ id: doc.id, ...doc.data() } as Claim);
  });

  return claims;
}
