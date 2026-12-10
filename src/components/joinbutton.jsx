import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
	clamp,
	Easing,
	Extrapolation,
	interpolate,
	ReduceMotion,
	useAnimatedStyle,
	useReducedMotion,
	useSharedValue,
	withDelay,
	withSequence,
	withSpring,
	withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const green = "#1EFF00";
const purple = "#340C7F";
const rose = "#F82E58";
const white = "#FFFFFF";

function random(min, max) {
	return min + Math.random() * (max - min);
}

const shapes = {
	strip: { width: 7, height: 14, borderRadius: 2 },
	dot: { width: 10, height: 10, borderRadius: 5 },
	square: { width: 10, height: 10, borderRadius: 2 },
};

// 14 stukjes confetti in een waaier boven de knop, 1 keer berekend bij het laden (elke keer dezelfde explosie is ok)
const confetti = Array.from({ length: 14 }, (_, i) => {
	const angle = ((-160 + (140 * i) / 13 + random(-8, 8)) * Math.PI) / 180;
	const distance = random(50, 110);
	const color = [green, rose, white, purple][i % 4];
	return {
		look: {
			...shapes[["strip", "dot", "square"][i % 3]],
			backgroundColor: color,
			// paars zie je amper op het grijs, dus witte rand
			borderWidth: 1.5,
			borderColor: color === purple ? white : color,
		},
		startX: Math.cos(angle) * 50,
		startY: 0,
		x: Math.cos(angle) * distance,
		y: Math.sin(angle) * distance * 1.4,
		fall: 50,
		spin: random(-360, 360),
		delay: random(0, 0.1),
		fadeFrom: 0.6,
	};
});

// 8 sterretjes en vormpjes boven het "Je bent erbij!"-bolletje, ze komen later en doven traag uit
const sparkles = Array.from({ length: 8 }, (_, i) => {
	const angle = ((-160 + (140 * i) / 7) * Math.PI) / 180;
	return {
		icon: ["sparkles", "star", "triangle-outline", "ellipse-outline"][i % 4],
		color: [green, white, rose][i % 3],
		size: random(14, 20),
		startX: Math.cos(angle) * 120,
		startY: Math.sin(angle) * 90 - 30,
		x: random(-15, 15),
		y: -25,
		fall: 0,
		spin: random(-60, 60),
		delay: random(0.15, 0.4),
		fadeFrom: 0.35,
	};
});

const pieces = [...confetti, ...sparkles];

// 1 stukje. burst gaat van 0 naar 1 en elk stukje rekent zelf zijn plek uit op de UI-thread
function Piece({ piece, burst }) {
	const style = useAnimatedStyle(() => {
		const t = clamp((burst.get() - piece.delay) / (1 - piece.delay), 0, 1);
		const out = 1 - Math.pow(1 - t, 3);
		return {
			opacity: interpolate(t, [0, 0.05, piece.fadeFrom, 1], [0, 1, 1, 0]),
			transform: [
				{ translateX: piece.startX + piece.x * out },
				{ translateY: piece.startY + piece.y * out + piece.fall * t * t },
				{ rotate: `${piece.spin * t}deg` },
				{ scale: interpolate(t, [0, 0.2, 1], [0.2, 1.15, 0.7]) },
			],
		};
	});

	return (
		<Animated.View style={[styles.piece, piece.look, style]}>
			{piece.icon ? <Ionicons name={piece.icon} size={piece.size} color={piece.color} /> : null}
		</Animated.View>
	);
}

// <JoinButton going={isGoing} onPress={fn} disabled={false} /> de "Ik ga!"-knop.
// Van niet gaan naar gaan: vinkje, confetti en "Je bent erbij!" (± 2 s). Afmelden: alleen de knop veert.
// onPress mag een promise geven: zolang die loopt en zolang de animatie loopt, kan je niet opnieuw drukken.
// going moet meteen omslaan in onPress (eerst tonen, dan naar de backend), anders zie je de animatie niet.
export default function JoinButton({ going, onPress, disabled, style }) {
	const reduceMotion = useReducedMotion();
	const [waiting, setWaiting] = useState(false);
	const [playing, setPlaying] = useState(false);
	const scale = useSharedValue(1);
	const check = useSharedValue(0);
	const cover = useSharedValue(0);
	const burst = useSharedValue(0);
	const bubble = useSharedValue(0);

	// mislukt de request, dan zet de pagina going terug op false en is alles meteen weg
	const party = playing && going;

	const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
	const coverStyle = useAnimatedStyle(() => ({ opacity: cover.get() }));
	const labelStyle = useAnimatedStyle(() => ({
		opacity: interpolate(check.get(), [0, 0.4], [1, 0], Extrapolation.CLAMP),
		transform: [{ scale: interpolate(check.get(), [0, 0.4], [1, 0.6], Extrapolation.CLAMP) }],
	}));
	const checkStyle = useAnimatedStyle(() => ({
		opacity: interpolate(check.get(), [0.1, 0.4], [0, 1], Extrapolation.CLAMP),
		transform: [{ rotate: `${(1 - check.get()) * -90}deg` }, { scale: 0.3 + check.get() * 0.7 }],
	}));
	const bubbleStyle = useAnimatedStyle(() => {
		const shown = bubble.get();
		return {
			opacity: clamp(shown, 0, 1),
			transform: [
				{ translateY: reduceMotion ? 0 : (1 - shown) * 16 },
				{ scale: reduceMotion ? 1 : 0.6 + shown * 0.4 },
			],
		};
	});

	// Bij reduce motion springt Reanimated zelf meteen naar het einde (geen beweging).
	// Daarom ReduceMotion.Never op het bolletje: dat mag wel nog kort faden.
	async function press() {
		scale.set(withSequence(withTiming(0.9, { duration: 100 }), withSpring(1, { duration: 400, dampingRatio: 0.4 })));

		if (!going) {
			setPlaying(true);
			check.set(0);
			check.set(withDelay(80, withSpring(1, { duration: 500, dampingRatio: 0.5 })));
			cover.set(1);
			cover.set(withDelay(1250, withTiming(0, { duration: 350 })));
			burst.set(0);
			burst.set(withTiming(1, { duration: 1700, easing: Easing.linear }));
			const pop = reduceMotion ? withTiming(1, { duration: 200 }) : withSpring(1, { duration: 450, dampingRatio: 0.5 });
			bubble.set(0);
			bubble.set(
				withSequence(
					ReduceMotion.Never,
					withDelay(300, pop),
					withDelay(
						800,
						withTiming(0, { duration: 300 }, (finished) => {
							"worklet";
							if (finished) {
								scheduleOnRN(setPlaying, false);
							}
						}),
					),
				),
			);
		}

		setWaiting(true);
		// onPress vangt zelf zijn fout op (zoals toggle in detail), anders blijft de knop op slot
		await onPress();
		setWaiting(false);
	}

	return (
		<View style={style}>
			{party && !reduceMotion ? (
				<View style={styles.burst} pointerEvents="none">
					{pieces.map((piece, index) => (
						<Piece key={index} piece={piece} burst={burst} />
					))}
				</View>
			) : null}

			<AnimatedPressable
				onPress={press}
				disabled={disabled || waiting || party}
				accessibilityRole="button"
				accessibilityLabel="Ik ga!"
				accessibilityState={{ selected: going }}
				style={[styles.button, going ? styles.joined : styles.join, scaleStyle]}
			>
				<Text style={[styles.label, going && styles.greenLabel]}>{going ? "✓ Ik ga!" : "Ik ga!"}</Text>

				{party && !reduceMotion ? (
					<Animated.View style={[styles.cover, coverStyle]}>
						<Animated.Text style={[styles.label, labelStyle]}>Ik ga!</Animated.Text>
						<Animated.View style={[styles.check, checkStyle]}>
							<Ionicons name="checkmark-circle" size={34} color={white} />
						</Animated.View>
					</Animated.View>
				) : null}
			</AnimatedPressable>

			{party ? (
				<View style={styles.bubbleRow} pointerEvents="none">
					<Animated.View style={[styles.bubble, bubbleStyle]}>
						<Text style={styles.bubbleText}>Je bent erbij!</Text>
					</Animated.View>
				</View>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	button: {
		height: 54,
		borderRadius: 999,
		alignItems: "center",
		justifyContent: "center",
	},
	join: {
		backgroundColor: green,
	},
	joined: {
		backgroundColor: "#3B3B40",
		borderWidth: 2,
		borderColor: green,
	},
	label: {
		fontFamily: "Reservation-Wide",
		fontSize: 20,
		color: white,
	},
	greenLabel: {
		color: green,
	},
	cover: {
		...StyleSheet.absoluteFill,
		borderRadius: 999,
		backgroundColor: green,
		alignItems: "center",
		justifyContent: "center",
	},
	check: {
		position: "absolute",
	},
	burst: {
		...StyleSheet.absoluteFill,
		alignItems: "center",
		justifyContent: "center",
	},
	piece: {
		position: "absolute",
	},
	bubbleRow: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: "100%",
		marginBottom: 14,
		alignItems: "center",
	},
	bubble: {
		backgroundColor: purple,
		borderWidth: 2,
		borderColor: green,
		borderRadius: 999,
		paddingHorizontal: 18,
		paddingVertical: 8,
	},
	bubbleText: {
		fontFamily: "Reservation-Wide",
		fontSize: 16,
		color: white,
	},
});
