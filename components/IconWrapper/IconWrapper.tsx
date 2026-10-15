import useUiStore from "@/storage/uiStore";
import iconIndex from "@/public/icons"
import Image from "next/image";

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

    if (iconPath.endsWith(".svg")) {

    } else if (iconPath.endsWith(".png")) {

    }

    return <Image className={className} style={{ imageRendering: 'pixelated', width: width, height: height }} width={32} height={32} src={iconPath} alt="" />
}