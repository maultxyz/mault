import { useShowsRuleList } from "@/features/bins/api/use-shows-rule-list";
import { BinConfigPanel } from "@/features/bins/components/bin-config-panel";
import { FlowQuestionEditor } from "@/features/bins/components/flow-question-editor";

export function RulesWorkspace() {
  const showsRuleList = useShowsRuleList();
  return showsRuleList ? <FlowQuestionEditor /> : <BinConfigPanel />;
}
