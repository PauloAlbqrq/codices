import { useState } from "react";
import Header from "../Header/Header";
import { Button } from "../ui/button";
import GradientPicker from "../ui/gradient-picker";

export default function HomeFeed() {
  const [value, setValue] = useState(
    "linear-gradient(135deg, rgba(17, 24, 39, 0.92) 0%, rgba(217, 119, 6, 0.66) 56%, rgba(255, 255, 255, 0.18) 100%)"
  )
  return (
    <div className="flex flex-col justify-center items-center flex-grow">
      <Header />
      <div className="flex justify-center items-center">
        <Button size="icon-lg" className="cursor-pointer" >&lt;</Button>
        <div className="bg-red-500 h-120 max-w-200 p-4 m-4">
          <p className="text-white text-justify text-xl">
            vvhbfbvhfuhvufihuvh ifvfduhvufdhv hvfuhdfuvhuf fvfvbefbfvubfevi
            fvdifvbuifhvuhe dfbvhhb
          </p>
        </div>
        <Button size="icon-lg" className="cursor-pointer">&gt;</Button>
      </div>
      <div className="flex justify-around items-center w-120 mx-auto mt-4">
        <Button size="icon" className="cursor-pointer" />
        <Button size="icon" className="cursor-pointer" />
        <Button size="icon" className="cursor-pointer" />
        <Button size="icon" className="cursor-pointer" />
        <Button size="icon" className="cursor-pointer" />
        <Button size="icon" className="cursor-pointer" />
        <Button size="icon" className="cursor-pointer" />
        <Button size="lg" className="cursor-pointer">Comentários</Button>
      </div>
    </div>
  );
}
