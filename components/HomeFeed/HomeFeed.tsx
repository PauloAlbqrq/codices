import { useEffect, useState } from "react";
import Header from "../Header/Header";
import { Button } from "../ui/button";
import GradientPicker from "../ui/gradient-picker";
import IconWrapper from "../IconWrapper/IconWrapper";
import useUserStore from "@/storage/userStore";
import { api } from "@/lib/apiFetch";


export default function HomeFeed() {
  const token = useUserStore((state) => state.accessToken);


  useEffect(() => {
    async function fetchPost() {
      const postRequest = await api.get("/posts");
      console.log((postRequest.data))
    }
    void fetchPost()
  }, [])

  return (
    <div className="flex flex-col justify-center items-center flex-grow">
      <Header />
      <div className="flex justify-center items-center">
        <Button size="icon-lg"  ><IconWrapper icon={"left_arrow"} /></Button>
        <div className="max-w-200 m-4">
          <div className="flex items-center mb-4">
            <div className="h-14 w-14 bg-green-500 rounded-full" />
            <div className="items-center ml-2">
              <b>tdydtyst</b>
              <p>@fgdfgdf - 20/11/2026 23:59</p>
            </div>
          </div>
          <div className="bg-red-500 h-120 max-w-200 p-4">
            <p className="text-white text-justify text-xl">
              vvhbfbvhfuhvufihuvh ifvfduhvufdhv hvfuhdfuvhuf fvfvbefbfvubfevi
              fvdifvbuifhvuhe dfbvhhb
            </p>
          </div>
        </div>
        <Button size="icon-lg" ><IconWrapper icon={"right_arrow"} /></Button>
      </div>
      <div className="flex justify-around items-center w-120 mx-auto mt-4">
        <Button size="icon" title="Amor" >❤️</Button>
        <Button size="icon" title="Apoio" >🫂</Button>
        <Button size="icon" title="Celebração" >🎉</Button>
        <Button size="icon" title="Pensativo" >🤔</Button>
        <Button size="icon" title="Analítico" >🧐</Button>
        <Button size="icon" title="Desaprovação" >👎</Button>
        <Button size="icon" title="Triste" >😢</Button>
        <Button size="lg" ><IconWrapper icon="comment" />Comentários</Button>
      </div>
    </div>
  );
}
