import { FileText, Map, Star, CalendarClock, FolderCheck } from "lucide-react";

export type Tab = "consult" | "roadmap" | "rider" | "pairmtg" | "policycollect";

export const TAB_ITEMS: { key: Tab; label: string; icon: React.ReactNode }[] = [
  {
    key: "pairmtg",
    label: "ペアMTG時入力",
    icon: <CalendarClock className="w-4 h-4" />,
  },
  {
    key: "consult",
    label: "コンサル入力",
    icon: <FileText className="w-4 h-4" />,
  },
  {
    key: "roadmap",
    label: "ロードマップ・ヒアリング",
    icon: <Map className="w-4 h-4" />,
  },
  {
    key: "rider",
    label: "特約追加・提案",
    icon: <Star className="w-4 h-4" />,
  },
  {
    key: "policycollect",
    label: "証券回収",
    icon: <FolderCheck className="w-4 h-4" />,
  },
];
