import type { Point } from "./rules";

// The keeper is drawn around his hips: (0, 0) is the belt, and his hands reach 122 above it when he stretches.
const armLength = 122;

const arm = (side: -1 | 1, hand: Point, bend: number) =>
  `M${17 * side} -48L${(17 * side + hand.x) / 2 + bend * side} ${(hand.y - 48) / 2}L${hand.x} ${hand.y}`;

type Pose = { leftArm: string; rightArm: string; leftHand: Point; rightHand: Point; leftLeg: string; rightLeg: string };

const legs = {
  standing: { leftLeg: "M-9 4L-21 40L-24 78", rightLeg: "M9 4L21 40L24 78" },
  bent: { leftLeg: "M-9 4L-32 22L-24 44", rightLeg: "M9 4L32 22L24 44" },
  stretched: { leftLeg: "M-8 4L-11 44L-16 84", rightLeg: "M8 4L24 34L8 58" },
};
// How much lower his hips are when his knees are bent.
const bentBy = 34;

const makePose = (leftHand: Point, rightHand: Point, bend: number, stance: keyof typeof legs): Pose => ({
  leftArm: arm(-1, leftHand, bend),
  rightArm: arm(1, rightHand, bend),
  leftHand,
  rightHand,
  ...legs[stance],
});

export const waitingPose = makePose({ x: -48, y: -58 }, { x: 48, y: -58 }, 14, "standing");

export type Dive = { pose: Pose; x: number; y: number; rotation: number };

// Finds the move that brings his hands to a point, measured from where his hips are. For a ball near him he moves his
// arms, and bends his knees when it is low. For a ball further away he stretches and turns his whole body towards it.
export function planDive(hands: Point): Dive {
  if (Math.abs(hands.x) < 80) {
    const isLow = hands.y > -30;
    const hipsMove = isLow ? bentBy : Math.min(0, hands.y + armLength);
    const height = hands.y - hipsMove;
    return {
      pose: makePose({ x: -9, y: height }, { x: 9, y: height }, 18, isLow ? "bent" : "standing"),
      x: hands.x,
      y: hipsMove,
      rotation: 0,
    };
  }
  const angle = Math.max(-88, Math.min(88, (Math.atan2(hands.x, -hands.y) * 180) / Math.PI));
  const turn = (angle * Math.PI) / 180;
  return {
    pose: makePose({ x: -9, y: -armLength }, { x: 9, y: -armLength }, 2, "stretched"),
    x: hands.x - Math.sin(turn) * armLength,
    y: hands.y + Math.cos(turn) * armLength,
    rotation: angle,
  };
}

const skin = "#b98563";

export function Keeper() {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Leg name="leftLeg" />
      <Leg name="rightLeg" />
      <path d="M-9 8 9 8" stroke="#5b4d4a" strokeWidth="26" />
      <path data-keeper="leftArm" d={waitingPose.leftArm} strokeWidth="13" className="stroke-lit" />
      <path data-keeper="rightArm" d={waitingPose.rightArm} strokeWidth="13" className="stroke-lit" />
      <path d="M-13-46H13L9-4H-9z" strokeWidth="13" className="fill-lit stroke-lit" />
      <path d="M0-60v8" stroke={skin} strokeWidth="11" />
      <circle cy="-76" r="15" fill={skin} />
      <g data-keeper="eyes" className="fill-wall">
        <circle cx="-5" cy="-75" r="2" />
        <circle cx="5" cy="-75" r="2" />
      </g>
      <path d="M-15-76a15 15 0 0 1 30 0q-6-9-15-9t-15 9z" className="fill-wall stroke-wall" strokeWidth="2" />
      <circle data-keeper="leftHand" cx={waitingPose.leftHand.x} cy={waitingPose.leftHand.y} r="10" className="fill-spray-red" />
      <circle data-keeper="rightHand" cx={waitingPose.rightHand.x} cy={waitingPose.rightHand.y} r="10" className="fill-spray-red" />
    </g>
  );
}

// One line drawn three times: the whole leg, the sock over its lower part, and the boot at its end.
function Leg({ name }: { name: "leftLeg" | "rightLeg" }) {
  const line = { "data-keeper": name, d: waitingPose[name], pathLength: 100 };
  return (
    <>
      <path {...line} stroke={skin} strokeWidth="14" />
      <path {...line} strokeWidth="14" strokeDasharray="0 58 100" className="stroke-chalk" />
      <path {...line} strokeWidth="17" strokeDasharray="0 97 100" className="stroke-spray-red" />
    </>
  );
}
