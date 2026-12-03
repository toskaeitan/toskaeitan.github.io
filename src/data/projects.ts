/**
 * 项目页数据源（纯内容）。
 * 页面展示与筛选规则由 src/config/projectsConfig.ts 控制。
 */
import type { ProjectItem } from "@/types/projectsConfig";

export const projectsData: ProjectItem[] = [
	{
		key: "etf-lookthrough",
		title: "ETF Lookthrough",
		summary:
			"连接 Schwab，查看组合持仓。穿透 ETF 并合并重复公司持仓，分析公司、行业和地区敞口；查看期权风险、持仓热力图、组合表现和成交记录。",
		category: "finance",
		phase: "shipped",
		technologies: ["Python", "JavaScript", "SQLite"],
		icon: "material-symbols:deployed-code-outline-rounded",
		logo: "/assets/projects/etf-lookthrough.svg",
		featured: true,
		website: "https://etflookthrough.com/",
	},
	{
		key: "atas-option-key-levels",
		title: "ATAS Option Key Levels",
		summary:
			"在 ATAS X 的 ES 和 NQ 图表上显示期权关键位。常规盘使用当日成交和报价，ES 隔夜接收实盘行情，NQ 隔夜用上一交易日的期权链估算 0 Gamma。",
		category: "finance",
		phase: "shipped",
		technologies: ["Python", "C#", "ATAS X"],
		icon: "material-symbols:deployed-code-outline-rounded",
		website: "/posts/atas-option-key-levels/",
		repository: "https://github.com/toskaeitan/ATAS-Option-KeyLevels",
	},
];

/** 获取所有项目数据列表 */
export function getProjectsList(): ProjectItem[] {
	return projectsData;
}
