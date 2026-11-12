import { useEffect, useState } from "react";
import Header from "../Header/Header";
import { Button } from "../ui/button";
import IconWrapper from "../IconWrapper/IconWrapper";
import useUserStore from "@/storage/userStore";
import { api } from "@/lib/apiFetch";
import usePostDisplayStore from "@/storage/postDisplayStore";
import Image from 'next/image';
import CommentSection from "../CommentSection/CommentSection";

export default function HomeFeed() {
  const { currentPostCount, setCurrentPostCount } = usePostDisplayStore();
  const { posts, setPosts } = usePostDisplayStore();
  const { accessToken } = useUserStore();
  useEffect(() => {
    const controller = new AbortController();
    async function fetchPost() {
      const postRequest = await api.get("/posts", { signal: controller.signal, });
      setPosts(postRequest.data.posts)
    }
    void fetchPost()

    return () => { controller.abort() }
  }, [accessToken])

  return (
    <div className="flex flex-col justify-center items-center flex-grow">
      <Header />
      <div className="flex w-full justify-center items-center">
        <Button size="icon-lg" onClick={() => { setCurrentPostCount(currentPostCount - 1) }} ><IconWrapper icon={"left_arrow"} /></Button>
        <div className="max-w-200 w-full m-4">
          <div className="flex items-center mb-4">
            {/* <div className="h-14 w-14 bg-green-500 rounded-full"> */}
            <Image className="h-14 w-14 bg-green-500 rounded-full" alt="aaa" width={100} height={100} src={posts[currentPostCount]?.author.avatarUrl as string} />
            {/* </div> */}
            <div className="items-center ml-2">
              <b>{posts[currentPostCount]?.author.displayName}</b>
              <p>@{posts[currentPostCount]?.author.handle} - {posts[currentPostCount]?.createdAt}</p>
            </div>
          </div>
          <div className="bg-red-500 h-120 max-w-200 p-4 overflow-y-scroll">
            <p className="wrap-anywhere text-white text-justify text-xl">
              {posts[currentPostCount]?.content || "aaa"}
            </p>
          </div>
        </div>
        <Button size="icon-lg" onClick={() => { setCurrentPostCount(currentPostCount + 1) }}><IconWrapper icon={"right_arrow"} /></Button>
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
    </div>
  );
}
