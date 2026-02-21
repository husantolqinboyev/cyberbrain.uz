import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, Clock, Trophy } from "lucide-react";
import { CyberCard, CyberCardHeader, CyberCardTitle, CyberCardContent } from "@/components/ui/cyber-card";
import { CyberInput } from "@/components/ui/cyber-input";
import { CyberButton } from "@/components/ui/cyber-button";
import { ImageUpload } from "@/components/teacher/ImageUpload";

interface Question {
  id?: string;
  question_text: string;
  options: string[];
  correct_option: number;
  time_seconds: number;
  max_points: number;
  order_index: number;
  image_url?: string | null;
  isNew?: boolean;
}

interface DraggableQuestionProps {
  question: Question;
  index: number;
  onUpdate: (index: number, updates: Partial<Question>) => void;
  onUpdateOption: (questionIndex: number, optionIndex: number, value: string) => void;
  onRemove: (index: number) => void;
}

export function DraggableQuestion({
  question,
  index,
  onUpdate,
  onUpdateOption,
  onRemove,
}: DraggableQuestionProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id || `new-${index}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <CyberCard className={isDragging ? "ring-2 ring-primary shadow-lg" : ""}>
        <CyberCardHeader>
          <CyberCardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded touch-none"
              >
                <GripVertical className="w-5 h-5 text-muted-foreground" />
              </button>
              <span>Savol {index + 1}</span>
            </div>
            <CyberButton
              variant="destructive"
              size="sm"
              onClick={() => onRemove(index)}
            >
              <Trash2 className="w-4 h-4" />
            </CyberButton>
          </CyberCardTitle>
        </CyberCardHeader>
        <CyberCardContent className="space-y-4">
          <CyberInput
            label="Savol matni"
            placeholder="Savolni kiriting..."
            value={question.question_text}
            onChange={(e) => onUpdate(index, { question_text: e.target.value })}
          />

          <ImageUpload
            value={question.image_url}
            onChange={(url) => onUpdate(index, { image_url: url })}
          />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <CyberInput
                label="Vaqt (soniya)"
                type="number"
                min={5}
                max={120}
                value={question.time_seconds}
                onChange={(e) => onUpdate(index, { time_seconds: parseInt(e.target.value) || 30 })}
              />
            </div>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-muted-foreground" />
              <CyberInput
                label="Maksimal ball"
                type="number"
                min={10}
                max={1000}
                value={question.max_points}
                onChange={(e) => onUpdate(index, { max_points: parseInt(e.target.value) || 100 })}
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="font-mono text-sm text-muted-foreground">Javob variantlari</label>
            {question.options.map((option, oIndex) => (
              <div key={oIndex} className="flex items-center gap-3">
                <input
                  type="radio"
                  name={`correct-${index}`}
                  checked={question.correct_option === oIndex}
                  onChange={() => onUpdate(index, { correct_option: oIndex })}
                  className="w-5 h-5 accent-accent"
                />
                <span className="font-display text-lg w-6">{String.fromCharCode(65 + oIndex)}.</span>
                <input
                  type="text"
                  placeholder={`Variant ${String.fromCharCode(65 + oIndex)}`}
                  value={option}
                  onChange={(e) => onUpdateOption(index, oIndex, e.target.value)}
                  className="flex-1 bg-input border-2 border-border p-2 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none transition-colors"
                />
              </div>
            ))}
            <p className="text-xs text-muted-foreground font-mono">
              To'g'ri javobni belgilash uchun radio tugmasini bosing
            </p>
          </div>
        </CyberCardContent>
      </CyberCard>
    </div>
  );
}
