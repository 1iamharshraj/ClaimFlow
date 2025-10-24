import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  orderBy,
} from "firebase/firestore";
import { db } from "./config";
import type { Claim } from "@/lib/types";
import type { AnalyzeClaimOutput } from "@/ai/flows/analyze-claim-and-generate-json";

export async function saveClaim(
  userId: string,
  ocrText: string,
  analysis: AnalyzeClaimOutput
) {
  try {
    const docRef = await addDoc(collection(db, "claims"), {
      userId,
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

export async function getClaims(userId: string): Promise<Claim[]> {
  const claims: Claim[] = [];
  const q = query(
    collection(db, "claims"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );

  const querySnapshot = await getDocs(q);
  querySnapshot.forEach((doc) => {
    claims.push({ id: doc.id, ...doc.data() } as Claim);
  });

  return claims;
}
