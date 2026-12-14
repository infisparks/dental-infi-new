"use client";
import dynamic from "next/dynamic";
import Loading from "../components/Loading";
const Practice = dynamic(() => import("../components/Practice"), {
  ssr: false,
  loading: Loading,
});
export default function Home() {
  return <Practice />;
}
