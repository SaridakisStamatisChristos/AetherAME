From Coq Require Import List Bool Arith.
Import ListNotations.
Inductive formula :=
 | Atom (n:nat) | Truth | Falsehood | Not (a:formula)
 | And (a b:formula) | Or (a b:formula) | Imp (a b:formula).
Fixpoint eval (v:list bool) (f:formula) : bool :=
 match f with
 | Atom n => nth n v false | Truth => true | Falsehood => false
 | Not a => negb (eval v a)
 | And a b => eval v a && eval v b
 | Or a b => eval v a || eval v b
 | Imp a b => negb (eval v a) || eval v b
 end.
Fixpoint valuations (n:nat) : list (list bool) :=
 match n with
 | O => [[]]
 | S k => map (cons false) (valuations k) ++ map (cons true) (valuations k)
 end.
Lemma valuations_complete : forall n v, length v = n -> In v (valuations n).
Proof.
 induction n as [|n IH]; intros v H; destruct v as [|b v]; simpl in H; try discriminate.
 - simpl. auto.
 - injection H as H. simpl. apply in_or_app.
   destruct b.
   + right. apply in_map. apply IH. exact H.
   + left. apply in_map. apply IH. exact H.
Qed.
Definition holds (v:list bool) (premises:list formula) (goal:formula) : bool :=
 negb (forallb (eval v) premises) || eval v goal.
Definition check (n:nat) (premises:list formula) (goal:formula) : bool :=
 forallb (fun v => holds v premises goal) (valuations n).
Theorem check_sound : forall n premises goal,
 check n premises goal = true ->
 forall v, length v = n ->
 (forall f, In f premises -> eval v f = true) ->
 eval v goal = true.
Proof.
 intros n premises goal H v L P.
 unfold check in H. rewrite forallb_forall in H.
 assert (V : In v (valuations n)) by (apply valuations_complete; exact L).
 specialize (H v V). unfold holds in H.
 assert (A : forallb (eval v) premises = true).
 { apply forallb_forall. exact P. }
 rewrite A in H. exact H.
Qed.
Print Assumptions check_sound.
