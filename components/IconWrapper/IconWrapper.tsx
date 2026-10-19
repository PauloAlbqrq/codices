import useUiStore from "@/storage/uiStore";
import iconIndex from "@/public/icons"
import Image from "next/image";
import InlineSVG from 'react-inlinesvg';

type IconName = keyof typeof iconIndex;

type IconWrapperProps = {
    icon: IconName;
    className?: string;
    width?: string;
    height?: string;
};

export default function IconWrapper({ icon, className, width = "1rem", height = "1rem" }: IconWrapperProps) {
    const iconTheme = useUiStore((state) => state.iconTheme);
    const iconPath = `/icons${iconIndex[icon][iconTheme]}`;
    let sizeMultiplier = 1

    if (iconTheme === "haiku") {
        sizeMultiplier = 1.5
    }

    if (iconPath.endsWith(".svg")) {
        return (
            <InlineSVG
                style={{
                    width: `calc(${width}*${sizeMultiplier})`, height: `calc(${height}*${sizeMultiplier})`,
                    display: "block",
                    flexShrink: 0,
                }} src={iconPath} />
        );

    } else if (iconPath.endsWith(".png")) {
        return <Image className={className} style={{ imageRendering: 'pixelated', width: `calc(${width}*${sizeMultiplier})`, height: `calc(${height}*${sizeMultiplier})` }} width={32} height={32} src={iconPath} alt="" />
    }

}