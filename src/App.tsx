import React, { useState, useEffect, useRef } from 'react';
import { 
  Dumbbell, 
  Calendar, 
  Upload, 
  CheckCircle2, 
  Activity, 
  X,
  Check,
  MoreHorizontal,
  AlertCircle,
  Download,
  FileDown,
  ChevronRight // Added missing import
} from 'lucide-react';

// --- Types & Interfaces ---

type Exercise = {
  name: string;
  sets: number;
  repsTarget: number;
  weight?: string; 
  notes?: string;
  completed: boolean;
  actualWeights: string[]; 
  actualReps: string[];    
  setNotes: string[];      
  setCompleted: boolean[]; 
};

type WorkoutDay = {
  id: string; 
  week: number;
  dayNumber: number; 
  title: string;
  exercises: Exercise[];
  completed: boolean;
  dateCompleted?: string;
};

type Program = WorkoutDay[];

// --- DEFAULT PROGRAM GENERATOR ---

const TEMPLATE_DAYS_FIXED = [
  {
    day: 1,
    title: "Push (Chest/Shoulders/Tri)",
    exercises: [
      "Cable Chest Fly",
      "Bb Overhead Press",
      "Rear Delt Fly",
      "Overhead Triceps Extension"
    ]
  },
  {
    day: 2,
    title: "Pull (Back/Biceps)",
    exercises: [
      "Pull-Ups",
      "Single Arm Dumbbell Row",
      "Overhead Triceps Extension"
    ]
  },
  {
    day: 3,
    title: "Legs + Core",
    exercises: [
      "Bb Back Squat", 
      "Calf Raises",
      "Hanging Knee Raises"
    ]
  }
];

const generateDefaultProgram = (): Program => {
  const program: Program = [];
  const TOTAL_WEEKS = 12;

  for (let w = 1; w <= TOTAL_WEEKS; w++) {
    let setsTarget = 3;
    if (w >= 5 && w <= 8) setsTarget = 4;
    if (w >= 9) setsTarget = 5;

    const repsTarget = 8 + ((w - 1) % 4);
    const weeklyDays = [];

    const day123 = TEMPLATE_DAYS_FIXED.map(t => {
      let exList = [...t.exercises];
      if (t.day === 1 && w % 2 === 0) {
         exList = ["Incline Dumbbell Press", "Bb Overhead Press", "Dumbbell Lateral Raise", "Hammer Curls"];
      } else if (t.day === 2 && w % 2 === 0) {
         exList = ["Pull-Ups", "Face Pulls", "Cable EZ-Bar Curl"];
      } else if (t.day === 3 && w % 2 === 0) {
         exList = ["Leg Extensions", "Walking Lunges", "Cable Woodchopper"];
      }
      return { ...t, exercises: exList };
    });

    weeklyDays.push(...day123);

    let day4Exercises: string[] = [];
    if (w % 2 !== 0) {
       day4Exercises = ["Cable Chest Fly", "Pull-Ups", "Single Arm Dumbbell Row", "Bb Overhead Press", "Rear Delt Fly", "Overhead Triceps Extension"];
    } else {
       const curlVariant = (w % 4 === 0) ? "Cable EZ-Bar Curl" : "Hammer Curls";
       day4Exercises = ["Incline Dumbbell Press", "Pull-Ups", "Face Pulls", "Bb Overhead Press", "Dumbbell Lateral Raise", curlVariant];
    }
    weeklyDays.push({ day: 4, title: "Upper Hypertrophy", exercises: day4Exercises });

    let day5Exercises: string[] = [];
    if (w % 2 !== 0) {
       const mainLeg = (w === 1) ? "Hip Thrusts" : "Bb Back Squat"; 
       day5Exercises = [mainLeg, "Calf Raises", "Cable Chest Fly", "Pull-Ups", "Single Arm Dumbbell Row", "Hanging Knee Raises"];
    } else {
       day5Exercises = ["Leg Extensions", "Walking Lunges", "Incline Dumbbell Press", "Pull-Ups", "Face Pulls", "Cable Woodchopper"];
    }
    weeklyDays.push({ day: 5, title: "Conditioning + Full Body", exercises: day5Exercises });

    weeklyDays.forEach(dayObj => {
      program.push({
        id: `w${w}-d${dayObj.day}`,
        week: w,
        dayNumber: dayObj.day,
        title: dayObj.title,
        completed: false,
        exercises: dayObj.exercises.map(name => ({
          name,
          sets: setsTarget,
          repsTarget: repsTarget,
          completed: false,
          actualWeights: new Array(setsTarget).fill(""),
          actualReps: new Array(setsTarget).fill(""),
          setNotes: new Array(setsTarget).fill(""),
          setCompleted: new Array(setsTarget).fill(false)
        }))
      });
    });
  }
  return program;
};

// --- HELPER: ROBUST CSV PARSER ---
const parseCSVLine = (text: string): string[] => {
  const regex = /(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g;
  const matches = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    let val = match[1];
    if (val) {
        if (val.startsWith('"') && val.endsWith('"')) {
            val = val.slice(1, -1);
        }
        matches.push(val.trim());
    }
  }
  return matches;
};

// --- HELPER: CSV EXPORTER ---
const downloadCSV = (program: Program) => {
  const headers = [
    "Date", "Week", "Day", "Exercise", "Sets Target", "Reps Target", 
    "Weight Used", "Reps Completed", "RPE (1-10)", "Notes", "% Progress", "Weight Change", "Est 1RM"
  ];
  let csvContent = headers.join(",") + "\n";

  program.forEach(day => {
    day.exercises.forEach(ex => {
        let date = "";
        if (day.completed && day.dateCompleted) {
            date = day.dateCompleted.includes('T') ? day.dateCompleted.split('T')[0] : day.dateCompleted;
        }
        const dayTitleClean = day.title.split('(')[0].trim();
        const dayStr = `Day ${day.dayNumber}: ${dayTitleClean}`; 
        const safeName = `"${ex.name.replace(/"/g, '""')}"`;
        let safeWeight = "";
        let safeRepsCompleted = "";
        if (ex.actualWeights && ex.actualWeights.some(w => w)) {
            safeWeight = `"${ex.actualWeights.filter(w=>w).join(', ')}"`;
        } else if (ex.weight) {
            safeWeight = `"${ex.weight}"`;
        }
        if (ex.actualReps && ex.actualReps.some(r => r)) {
            safeRepsCompleted = `"${ex.actualReps.filter(r=>r).join(', ')}"`;
        }
        const safeNotes = ex.notes ? `"${ex.notes.replace(/"/g, '""')}"` : "";
        const row = [date, day.week, dayStr, safeName, ex.sets, ex.repsTarget, safeWeight, safeRepsCompleted, "", safeNotes, "", "", ""];
        csvContent += row.join(",") + "\n";
    });
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Workout_Log_Updated_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// --- CONFETTI ENGINE (THE SWEAT EFFECT) ---
const SweatConfetti = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const emojis = ['💦', '💪', '🍆', '🐣'];
    const particles: any[] = [];

    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height, // Start above screen
        size: Math.random() * 20 + 20, // 20px to 40px
        speed: Math.random() * 3 + 2,
        emoji: emojis[Math.floor(Math.random() * emojis.length)],
        oscillation: Math.random() * 0.1
      });
    }

    let animationFrameId: number;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      particles.forEach(p => {
        ctx.font = `${p.size}px Arial`;
        ctx.fillText(p.emoji, p.x, p.y);
        
        p.y += p.speed;
        p.x += Math.sin(p.y * 0.05) * 0.5; // Slight sway

        // Reset if goes off screen
        if (p.y > canvas.height) {
          p.y = -50;
          p.x = Math.random() * canvas.width;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 z-0 pointer-events-none opacity-60" />;
};


// --- COMPONENTS ---

const Dashboard = ({ 
  program, 
  onStartWorkout, 
  onReset 
}: { 
  program: Program, 
  onStartWorkout: (id: string) => void,
  onReset: () => void 
}) => {
  const nextWorkoutIndex = program.findIndex(d => !d.completed);
  const nextWorkout = nextWorkoutIndex !== -1 ? program[nextWorkoutIndex] : null;
  const completedCount = program.filter(d => d.completed).length;
  const progress = (completedCount / program.length) * 100;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
          <p className="text-slate-400 text-xs uppercase font-bold tracking-wider">Progress</p>
          <div className="flex items-end gap-2">
            <span className="text-2xl font-bold text-white">{Math.round(progress)}%</span>
            <span className="text-xs text-slate-400 mb-1">completed</span>
          </div>
          <div className="w-full bg-slate-700 h-1.5 mt-2 rounded-full overflow-hidden">
            <div className="bg-blue-500 h-full transition-all duration-1000" style={{ width: `${progress}%` }}></div>
          </div>
        </div>
        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
          <p className="text-slate-400 text-xs uppercase font-bold tracking-wider">Current Phase</p>
          <span className="text-lg font-bold text-white">
             {nextWorkout ? (nextWorkout.week <= 4 ? "Base Volume" : nextWorkout.week <= 8 ? "High Volume" : "Peak Volume") : "Complete"}
          </span>
          <p className="text-xs text-slate-400">
            {nextWorkout ? `Week ${nextWorkout.week}` : "Done!"}
          </p>
        </div>
      </div>

      {nextWorkout ? (
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 shadow-xl shadow-blue-900/20 text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
              <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-medium backdrop-blur-sm">
                Week {nextWorkout.week} • Day {nextWorkout.dayNumber}
              </span>
              <Dumbbell className="w-6 h-6 text-blue-200" />
            </div>
            <h2 className="text-3xl font-bold mb-1">{nextWorkout.title}</h2>
            <p className="text-blue-100 mb-6 text-sm">
              Target: {nextWorkout.exercises[0].repsTarget} Reps • {nextWorkout.exercises[0].sets} Sets
            </p>
            <button 
              onClick={() => onStartWorkout(nextWorkout.id)}
              className="w-full bg-white text-blue-700 font-bold py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors active:scale-95"
            >
              Start Workout <ChevronRight size={20} />
            </button>
          </div>
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -ml-8 -mb-8 w-40 h-40 bg-indigo-500/30 rounded-full blur-3xl"></div>
        </div>
      ) : (
        <div className="bg-green-900/30 border border-green-500/30 p-8 rounded-2xl text-center">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white">Program Complete!</h3>
          <p className="text-slate-400 mt-2">You've finished the 12-week block.</p>
          <button onClick={onReset} className="mt-4 text-sm text-green-400 underline">Reset Program</button>
        </div>
      )}

      {/* Up Next List Preview */}
      <div className="bg-slate-900 rounded-xl p-5 border border-slate-800">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Activity size={18} className="text-blue-500"/> Routine Snapshot
        </h3>
        <div className="space-y-3">
          {nextWorkout?.exercises.slice(0, 4).map((ex, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
              <span className="text-slate-300 text-sm font-medium">{ex.name}</span>
              <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
                {ex.sets} x {ex.repsTarget}
              </span>
            </div>
          ))}
          {nextWorkout && nextWorkout.exercises.length > 4 && (
             <div className="text-center text-xs text-slate-500 pt-1">
               + {nextWorkout.exercises.length - 4} more exercises
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

// 2. Active Workout Mode (Granular)
const ActiveWorkout = ({ 
  workout, 
  fullHistory, 
  onSave, 
  onCancel 
}: { 
  workout: WorkoutDay,
  fullHistory: Program, 
  onSave: (updatedWorkout: WorkoutDay) => void,
  onCancel: () => void
}) => {
  const [localWorkout, setLocalWorkout] = useState<WorkoutDay>(() => {
    const deepCopy = JSON.parse(JSON.stringify(workout));
    deepCopy.exercises.forEach((ex: Exercise) => {
      if (!ex.actualWeights || ex.actualWeights.length !== ex.sets) {
        ex.actualWeights = new Array(ex.sets).fill(ex.weight?.split(',')[0] || "");
      }
      if (!ex.actualReps || ex.actualReps.length !== ex.sets) {
        ex.actualReps = new Array(ex.sets).fill("");
      }
      if (!ex.setNotes || ex.setNotes.length !== ex.sets) {
        ex.setNotes = new Array(ex.sets).fill("");
      }
      if (!ex.setCompleted || ex.setCompleted.length !== ex.sets) {
        ex.setCompleted = new Array(ex.sets).fill(false);
      }
    });
    return deepCopy;
  });

  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const getLastSessionMax = (exerciseName: string): string => {
    const currentIndex = fullHistory.findIndex(d => d.id === workout.id);
    if (currentIndex <= 0) return "0";

    for (let i = currentIndex - 1; i >= 0; i--) {
      const pastDay = fullHistory[i];
      if (pastDay.completed) {
        const pastEx = pastDay.exercises.find(e => 
            e.name.toLowerCase() === exerciseName.toLowerCase() ||
            exerciseName.toLowerCase().includes(e.name.toLowerCase()) ||
            e.name.toLowerCase().includes(exerciseName.toLowerCase())
        );
        
        if (pastEx) {
          if (pastEx.actualWeights && pastEx.actualWeights.some(w => w)) {
             const nums = pastEx.actualWeights
               .map(w => parseFloat(w))
               .filter(n => !isNaN(n));
             if (nums.length > 0) return Math.max(...nums).toString();
          }

          if (pastEx.weight) {
            const nums = pastEx.weight.split(/[,/]/)
              .map(s => parseFloat(s.trim()))
              .filter(n => !isNaN(n));
             if (nums.length > 0) return Math.max(...nums).toString();
          }
        }
      }
    }
    return "0";
  };

  const updateSetData = (
    exIndex: number, 
    setIndex: number, 
    field: 'actualWeights' | 'actualReps' | 'setNotes', 
    value: string
  ) => {
    const updated = { ...localWorkout };
    updated.exercises[exIndex][field][setIndex] = value;
    setLocalWorkout(updated);
  };

  const toggleSetComplete = (exIndex: number, setIndex: number) => {
    const updated = { ...localWorkout };
    const ex = updated.exercises[exIndex];
    
    // Toggle completion status
    const isNowComplete = !ex.setCompleted[setIndex];
    ex.setCompleted[setIndex] = isNowComplete;

    // AUTO-POPULATE LOGIC
    if (isNowComplete) {
      // 1. Auto-fill Weight if empty
      if (!ex.actualWeights[setIndex] || ex.actualWeights[setIndex].trim() === "") {
        const lastMax = getLastSessionMax(ex.name);
        if (lastMax !== "0") {
          ex.actualWeights[setIndex] = lastMax;
        } else if (setIndex > 0 && ex.actualWeights[setIndex - 1]) {
           // If no history, try using previous set's weight
           ex.actualWeights[setIndex] = ex.actualWeights[setIndex - 1];
        }
      }

      // 2. Auto-fill Reps if empty
      if (!ex.actualReps[setIndex] || ex.actualReps[setIndex].trim() === "") {
        ex.actualReps[setIndex] = ex.repsTarget.toString();
      }
    }

    setLocalWorkout(updated);
  };

  const toggleNoteVisibility = (exIndex: number, setIndex: number) => {
    const key = `${exIndex}-${setIndex}`;
    setExpandedNotes(prev => ({...prev, [key]: !prev[key]}));
  };

  const handleFinish = () => {
    const finishedWorkout = { ...localWorkout };
    finishedWorkout.exercises = finishedWorkout.exercises.map(ex => {
      const weightSummary = ex.actualWeights.filter(w => w.trim() !== "").join(", ");
      const notesSummary = ex.setNotes.filter(n => n.trim() !== "").join("; ");
      
      return {
        ...ex,
        weight: weightSummary,
        notes: notesSummary,
        completed: ex.setCompleted.every(c => c === true) 
      };
    });

    finishedWorkout.completed = true;
    finishedWorkout.dateCompleted = new Date().toISOString();
    onSave(finishedWorkout);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950">
      <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-20">
        <button onClick={onCancel} className="text-slate-400 text-sm">Cancel</button>
        <div className="text-center">
          <h2 className="text-white font-bold text-sm">W{workout.week} / D{workout.dayNumber}</h2>
          <p className="text-slate-400 text-xs">{workout.title}</p>
        </div>
        <button 
          onClick={handleFinish}
          className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold hover:bg-green-500 shadow-lg shadow-green-900/20"
        >
          FINISH
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-20">
        {localWorkout.exercises.map((ex, exIndex) => {
          const lastMax = getLastSessionMax(ex.name);
          
          return (
            <div key={exIndex} className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-sm">
              <div className="bg-slate-800/50 p-3 border-b border-slate-800 flex justify-between items-center">
                <div>
                  <h3 className="text-white font-semibold text-base">{ex.name}</h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-slate-400 text-xs">Target: {ex.sets} × {ex.repsTarget}</span>
                    <span className="text-xs font-medium text-amber-400 bg-amber-900/20 px-2 py-0.5 rounded border border-amber-900/30">
                       Last Max: {lastMax} lbs
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2 space-y-2">
                <div className="grid grid-cols-[30px_1fr_1fr_40px] gap-2 px-2 text-xs text-slate-500 font-medium uppercase tracking-wider mb-1">
                  <div className="flex items-center justify-center">#</div>
                  <div>Lbs</div>
                  <div>Reps</div>
                  <div className="text-center">Done</div>
                </div>
                
                {ex.actualWeights.map((weight, setIndex) => (
                  <div key={setIndex} className="space-y-2">
                    <div className={`grid grid-cols-[30px_1fr_1fr_40px] gap-2 items-center p-2 rounded-lg transition-colors ${ex.setCompleted[setIndex] ? 'bg-green-900/10 border border-green-900/30' : 'bg-slate-950 border border-slate-800'}`}>
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span className={`text-sm font-bold ${ex.setCompleted[setIndex] ? 'text-green-500' : 'text-slate-500'}`}>
                          {setIndex + 1}
                        </span>
                        <button 
                          onClick={() => toggleNoteVisibility(exIndex, setIndex)}
                          className={`text-xs p-1 rounded hover:bg-slate-800 ${ex.setNotes[setIndex] ? 'text-blue-400' : 'text-slate-600'}`}
                        >
                          <MoreHorizontal size={14} />
                        </button>
                      </div>

                      <input 
                        type="text" 
                        inputMode="decimal"
                        placeholder={lastMax !== "0" ? lastMax : "-"} 
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-white text-center font-mono focus:border-blue-500 outline-none placeholder:text-slate-700"
                        value={weight}
                        onChange={(e) => updateSetData(exIndex, setIndex, 'actualWeights', e.target.value)}
                      />

                      <input 
                        type="number"
                        inputMode="numeric" 
                        placeholder={ex.repsTarget.toString()}
                        className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-white text-center font-mono focus:border-blue-500 outline-none"
                        value={ex.actualReps[setIndex]}
                        onChange={(e) => updateSetData(exIndex, setIndex, 'actualReps', e.target.value)}
                      />

                      <button 
                        onClick={() => toggleSetComplete(exIndex, setIndex)}
                        className={`h-9 w-full rounded-md flex items-center justify-center border transition-all ${
                          ex.setCompleted[setIndex] 
                            ? 'bg-green-500 border-green-500 text-white' 
                            : 'bg-slate-800 border-slate-700 text-slate-500 hover:border-slate-500'
                        }`}
                      >
                        {ex.setCompleted[setIndex] && <Check size={18} strokeWidth={3} />}
                      </button>
                    </div>

                    {(expandedNotes[`${exIndex}-${setIndex}`] || ex.setNotes[setIndex]) && (
                      <div className="pl-10 pr-2 pb-2 animate-in slide-in-from-top-1">
                        <input 
                          type="text" 
                          placeholder="Add notes for this set..."
                          className="w-full bg-slate-900/50 border border-slate-800 rounded-md py-1.5 px-3 text-xs text-slate-300 focus:border-blue-500/50 outline-none"
                          value={ex.setNotes[setIndex]}
                          onChange={(e) => updateSetData(exIndex, setIndex, 'setNotes', e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <div className="text-center text-slate-500 text-xs py-4">
          All changes are saved automatically as you type.
        </div>
      </div>
    </div>
  );
};

// 3. Importer Component
const Importer = ({ onImport }: { onImport: (data: Program) => void }) => {
  const [error, setError] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccessMsg("");

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split('\n');
        const newProgram = generateDefaultProgram(); 
        
        lines.forEach((line, index) => {
           if (index === 0) return;

           const cols = parseCSVLine(line);
           if (cols.length >= 4) {
             const dateStr = cols[0]; 
             const weekStr = cols[1];
             const dayStr = cols[2]; 
             const exerciseName = cols[3]; 
             const weightStr = cols[6]; 
             
             const dayMatch = dayStr?.match(/Day (\d)/);
             
             if (weekStr && dayMatch) {
                const w = parseInt(weekStr);
                const d = parseInt(dayMatch[1]);
                
                const dayObj = newProgram.find(p => p.week === w && p.dayNumber === d);
                if (dayObj) {
                  if (dateStr && dateStr.trim().length > 0) {
                     dayObj.completed = true;
                     dayObj.dateCompleted = dateStr;
                  }

                  const exObj = dayObj.exercises.find(e => 
                    exerciseName.toLowerCase().includes(e.name.toLowerCase()) || 
                    e.name.toLowerCase().includes(exerciseName.toLowerCase())
                  );

                  if (exObj && weightStr && weightStr.trim().length > 0) {
                    exObj.completed = true;
                    exObj.weight = weightStr; 
                    const weights = weightStr.split(/,|;/).map(s => s.trim());
                    if (weights.length > 0) {
                        for(let i=0; i < Math.min(weights.length, exObj.sets); i++) {
                            exObj.actualWeights[i] = weights[i];
                        }
                        exObj.setCompleted.fill(true, 0, Math.min(weights.length, exObj.sets));
                    }
                  }
                }
             }
           }
        });
        
        const completed = newProgram.filter(p => p.completed).length;
        setSuccessMsg(`Success! Found ${completed} completed workout days.`);
        setTimeout(() => {
           onImport(newProgram);
        }, 1500);

      } catch (err) {
        console.error(err);
        setError("Failed to parse CSV. Please ensure it follows the format.");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-6 text-center space-y-6">
      <div className="bg-blue-900/20 border border-blue-500/30 p-4 rounded-xl text-left">
        <h4 className="text-blue-200 font-bold text-sm flex items-center gap-2 mb-2">
           <AlertCircle size={16} /> Important: Connection
        </h4>
        <p className="text-slate-400 text-xs leading-relaxed">
           This app runs in your browser. It does not automatically see your Excel file. 
           You must upload your <strong>Workout Log.csv</strong> below to sync your progress.
        </p>
      </div>
      <div className="border-2 border-dashed border-slate-700 rounded-xl p-8 bg-slate-800/50 hover:bg-slate-800 transition-colors">
        <Upload className="mx-auto h-12 w-12 text-slate-400 mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Upload Log</h3>
        <p className="text-slate-400 text-sm mb-6">Select "Workout Log.csv"</p>
        <input 
          type="file" 
          accept=".csv"
          onChange={handleFileUpload}
          className="block w-full text-sm text-slate-500
            file:mr-4 file:py-2 file:px-4
            file:rounded-full file:border-0
            file:text-sm file:font-semibold
            file:bg-blue-600 file:text-white
            hover:file:bg-blue-700
            cursor-pointer"
        />
        {error && <p className="text-red-400 text-sm mt-4 font-medium">{error}</p>}
        {successMsg && <p className="text-green-400 text-sm mt-4 font-medium flex items-center justify-center gap-2"><Check size={16}/> {successMsg}</p>}
      </div>
    </div>
  );
};

// --- SUCCESS MODAL ---
const SuccessModal = ({ 
  program, 
  onClose 
}: { 
  program: Program, 
  onClose: () => void 
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <SweatConfetti />
      <div className="bg-slate-900 w-full max-w-sm rounded-2xl border border-slate-700 shadow-2xl p-6 text-center animate-in zoom-in-95 duration-200 relative z-10">
        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 size={40} className="text-green-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Workout Saved!</h2>
        <p className="text-slate-400 text-sm mb-6">
          Great job! Your progress has been updated locally. Do you want to download a backup copy?
        </p>
        
        <div className="space-y-3">
          <button 
            onClick={() => downloadCSV(program)}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <Download size={20} /> Download Updated Log (.csv)
          </button>
          
          <button 
            onClick={onClose}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium py-3.5 rounded-xl transition-colors"
          >
            Close & Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MAIN APP ---

const App = () => {
  const [view, setView] = useState('dashboard');
  const [program, setProgram] = useState<Program>([]);
  const [activeWorkoutId, setActiveWorkoutId] = useState<string | null>(null);
  const [selectedScheduleDay, setSelectedScheduleDay] = useState<WorkoutDay | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('workout_program_v1');
    if (saved) {
      setProgram(JSON.parse(saved));
    } else {
      setProgram(generateDefaultProgram());
    }
  }, []);

  useEffect(() => {
    if (program.length > 0) {
      localStorage.setItem('workout_program_v1', JSON.stringify(program));
    }
  }, [program]);

  const handleStartWorkout = (id: string) => {
    setActiveWorkoutId(id);
    setView('workout');
  };

  const handleSaveWorkout = (updatedDay: WorkoutDay) => {
    const newProgram = program.map(p => p.id === updatedDay.id ? updatedDay : p);
    setProgram(newProgram);
    setActiveWorkoutId(null);
    setView('dashboard');
    // Trigger success modal
    setShowSuccessModal(true);
  };

  const handleImport = (importedProgram: Program) => {
    setProgram(importedProgram);
    setView('dashboard');
  };

  const handleReset = () => {
    if(confirm("Are you sure? This will wipe all progress.")) {
      setProgram(generateDefaultProgram());
      localStorage.removeItem('workout_program_v1');
    }
  };

  const renderContent = () => {
    if (view === 'workout' && activeWorkoutId) {
      const workout = program.find(p => p.id === activeWorkoutId);
      if (workout) return <ActiveWorkout workout={workout} fullHistory={program} onSave={handleSaveWorkout} onCancel={() => setView('dashboard')} />;
    }

    if (view === 'import') {
      return <Importer onImport={handleImport} />;
    }

    if (view === 'schedule') {
      return (
        <div className="space-y-4">
           {Array.from(new Set(program.map(p => p.week))).map(weekNum => (
             <div key={weekNum} className="bg-slate-800 rounded-xl overflow-hidden shadow-lg border border-slate-700/50">
               <div className="bg-slate-700/50 px-4 py-2 font-bold text-white text-xs uppercase tracking-wider flex justify-between">
                 <span>Week {weekNum}</span>
                 {weekNum >= 9 ? <span className="text-orange-400">Peak Volume</span> : weekNum >= 5 ? <span className="text-blue-400">High Volume</span> : <span className="text-slate-400">Base Volume</span>}
               </div>
               <div>
                 {program.filter(p => p.week === weekNum).map(day => (
                   <div 
                      key={day.id} 
                      onClick={() => setSelectedScheduleDay(day)}
                      className={`p-3 flex justify-between items-center border-b border-slate-700 last:border-0 cursor-pointer hover:bg-slate-700/40 transition-colors ${day.completed ? 'bg-slate-800/30' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ${day.completed ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-slate-600'}`}></div>
                        <div>
                          <p className="text-sm font-medium text-slate-200">Day {day.dayNumber}</p>
                          <p className="text-xs text-slate-500">{day.title.split('(')[0]}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                         {day.completed ? <span className="text-xs text-green-500 font-medium">Done</span> : <span className="text-xs text-slate-600">{day.exercises[0].sets} sets</span>}
                         <ChevronRight size={16} className="text-slate-600"/>
                      </div>
                   </div>
                 ))}
               </div>
             </div>
           ))}
           
           {selectedScheduleDay && (
              <div 
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" 
                onClick={() => setSelectedScheduleDay(null)}
              >
                <div 
                  className="bg-slate-900 w-full max-w-sm rounded-2xl border border-slate-800 shadow-2xl overflow-hidden scale-100 animate-in zoom-in-95 duration-200" 
                  onClick={e => e.stopPropagation()}
                >
                  <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
                      <div>
                        <h3 className="text-white font-bold">Week {selectedScheduleDay.week} • Day {selectedScheduleDay.dayNumber}</h3>
                        <p className="text-slate-400 text-xs">{selectedScheduleDay.title}</p>
                      </div>
                      <button onClick={() => setSelectedScheduleDay(null)} className="text-slate-400 hover:text-white bg-slate-800 p-1.5 rounded-full transition-colors">
                        <X size={20} />
                      </button>
                  </div>
                  <div className="p-4 max-h-[60vh] overflow-y-auto space-y-3">
                      {selectedScheduleDay.exercises.map((ex, i) => (
                        <div key={i} className="flex flex-col bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
                          <div className="flex justify-between items-start mb-2">
                             <div className="pr-4">
                                <p className="text-sm text-slate-200 font-medium leading-tight">{ex.name}</p>
                                {ex.weight && <p className="text-xs text-slate-400 mt-1 font-mono">{ex.weight}</p>}
                             </div>
                             <div className="flex flex-col items-end gap-1 min-w-[60px]">
                                <span className="text-xs text-blue-300 bg-blue-900/30 px-2 py-1 rounded-md font-medium border border-blue-500/20 whitespace-nowrap">
                                  {ex.sets} x {ex.repsTarget}
                                </span>
                             </div>
                          </div>
                          {ex.actualWeights && ex.actualWeights.some(w => w) && (
                             <div className="grid grid-cols-5 gap-1 mt-2 pt-2 border-t border-slate-800/50">
                               {ex.actualWeights.map((w, idx) => (
                                 w && (
                                   <div key={idx} className="text-center bg-slate-800 rounded p-1">
                                      <div className="text-[10px] text-slate-500">#{idx+1}</div>
                                      <div className="text-xs font-mono text-white">{w}</div>
                                   </div>
                                 )
                               ))}
                             </div>
                          )}
                        </div>
                      ))}
                  </div>
                  {!selectedScheduleDay.completed && (
                    <div className="p-4 border-t border-slate-800 bg-slate-900">
                      <button 
                        onClick={() => {
                          handleStartWorkout(selectedScheduleDay.id);
                          setSelectedScheduleDay(null);
                        }}
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl text-sm transition-colors"
                      >
                        Start This Workout
                      </button>
                    </div>
                  )}
                </div>
              </div>
           )}
        </div>
      );
    }

    return <Dashboard program={program} onStartWorkout={handleStartWorkout} onReset={handleReset} />;
  };

  return (
    <div className="bg-slate-950 min-h-screen text-slate-200 font-sans selection:bg-blue-500/30 relative">
      
      {showSuccessModal && (
        <SuccessModal program={program} onClose={() => setShowSuccessModal(false)} />
      )}

      {view !== 'workout' && (
        <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm">
          <div className="max-w-md mx-auto px-3 py-3 flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Koby Daddy<span className="text-blue-500">.</span></h1>
              <p className="text-xs text-slate-400">12-Week Hypertrophy</p>
            </div>
            <div className="flex gap-2">
               <button 
                  onClick={() => downloadCSV(program)}
                  className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition text-blue-400"
                  title="Download CSV"
               >
                  <FileDown size={18} />
               </button>
               <button onClick={() => setView('import')} className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition">
                 <Upload size={18} />
               </button>
            </div>
          </div>
        </header>
      )}

      <main className={`max-w-md mx-auto min-h-[85vh] ${view === 'workout' ? 'p-0' : 'p-6'}`}>
        {renderContent()}
      </main>

      {view !== 'workout' && (
        <nav className="fixed bottom-0 left-0 right-0 bg-slate-900 border-t border-slate-800 pb-safe">
          <div className="max-w-md mx-auto flex justify-around p-4">
            <button 
              onClick={() => setView('dashboard')}
              className={`flex flex-col items-center gap-1 text-xs font-medium ${view === 'dashboard' ? 'text-blue-500' : 'text-slate-500'}`}
            >
              <Activity size={24} />
              Home
            </button>
            <button 
              onClick={() => setView('schedule')}
              className={`flex flex-col items-center gap-1 text-xs font-medium ${view === 'schedule' ? 'text-blue-500' : 'text-slate-500'}`}
            >
              <Calendar size={24} />
              Schedule
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default App;