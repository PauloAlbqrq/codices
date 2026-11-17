import { useEffect, useState } from "react";
import HomeHeader from "../HomeHeader/HomeHeader";
import { Button } from "../ui/button";
import IconWrapper from "../IconWrapper/IconWrapper";
import useUserStore from "@/storage/userStore";
import { api } from "@/lib/apiFetch";
import usePostDisplayStore from "@/storage/postDisplayStore";
import Image from 'next/image';
import CommentSection from "../CommentSection/CommentSection";
import Link from "next/link";

export default function PostsFeed() {
  const { currentPostCount, setCurrentPostCount, posts } = usePostDisplayStore();
  const authorDisplayName = posts[currentPostCount]?.author.displayName;
  const authorHandle = posts[currentPostCount]?.author.handle;
  const postCreationTime = posts[currentPostCount]?.createdAt;


  return (
    <>
      <div className="flex w-full justify-center items-center">
        <Button size="icon-lg" onClick={() => { if (currentPostCount > 0) setCurrentPostCount(currentPostCount - 1) }} ><IconWrapper icon={"left_arrow"} /></Button>
        <div className="max-w-200 w-full m-4">
          <div className="flex items-center mb-4">
            {/* <div className="h-14 w-14 bg-green-500 rounded-full"> */}
            <Link href={`/${authorHandle}/`}>
              <Image className="h-14 w-14 bg-green-500 rounded-full" alt="aaa" width={100} height={100} src={posts[currentPostCount]?.author.avatarUrl as string} />
            </Link>
            {/* </div> */}
            <div className="items-center ml-2">
              <b><Link href={`/${authorHandle}/`}>{authorDisplayName}</Link></b>
              <div><Link href={`/${authorHandle}/`}>@{authorHandle}</Link> - {postCreationTime}</div>
            </div>
          </div>
          <div className="bg-red-500 h-120 max-w-200 p-4 overflow-y-scroll">
            <p className="wrap-anywhere text-white text-justify text-xl">
              {posts[currentPostCount]?.content || "aaa"}
            </p>
          </div>
        </div>
        <Button size="icon-lg" onClick={() => { if (currentPostCount < posts.length - 1) setCurrentPostCount(currentPostCount + 1) }}><IconWrapper icon={"right_arrow"} /></Button>
      </div>
      <div className="flex justify-around items-center w-120 mx-auto mt-4">
        <Button size="icon" title="Amor" >❤️</Button>
        <Button size="icon" title="Apoio" >🫂</Button>
        <Button size="icon" title="Celebração" >🎉</Button>
        <Button size="icon" title="Pensativo" >🤔</Button>
        <Button size="icon" title="Analítico" >🧐</Button>
        <Button size="icon" title="Desaprovação" >👎</Button>
        <Button size="icon" title="Triste" >😢</Button>
        <CommentSection />
      </div>
    </>
  );
}
