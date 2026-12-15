From Coq Require Import ZArith List Bool Ring.
Import ListNotations.
Open Scope Z_scope.

Definition poly := list Z.
Fixpoint eval (p:poly) (x:Z) : Z :=
 match p with [] => 0 | a::r => a + x * eval r x end.
Fixpoint padd (p q:poly) : poly :=
 match p,q with
 | [],_ => q | _,[] => p
 | a::r,b::s => (a+b)::padd r s
 end.
Fixpoint scale (a:Z) (p:poly) : poly :=
 match p with [] => [] | b::r => (a*b)::scale a r end.
Fixpoint pmul (p q:poly) : poly :=
 match p with [] => [] | a::r => padd (scale a q) (0::pmul r q) end.

Lemma eval_add : forall p q x, eval (padd p q) x = eval p x + eval q x.
Proof.
 induction p as [|a p IH]; intros q x; destruct q as [|b q]; simpl; try ring.
 rewrite IH. ring.
Qed.
Lemma eval_scale : forall a p x, eval (scale a p) x = a * eval p x.
Proof.
 intros a p; induction p as [|b p IH]; intro x; simpl.
 - ring.
 - rewrite IH. ring.
Qed.
Lemma eval_mul : forall p q x, eval (pmul p q) x = eval p x * eval q x.
Proof.
 induction p as [|a p IH]; intros q x; simpl.
 - ring.
 - rewrite eval_add, eval_scale. simpl. rewrite IH. ring.
Qed.

Inductive expr := Lit (z:Z) | X | Add (a b:expr) | Mul (a b:expr) | Neg (a:expr).
Fixpoint denote (e:expr) (x:Z) : Z :=
 match e with Lit z => z | X => x | Add a b => denote a x + denote b x
 | Mul a b => denote a x * denote b x | Neg a => - denote a x end.
Fixpoint normalize (e:expr) : poly :=
 match e with Lit z => [z] | X => [0;1]
 | Add a b => padd (normalize a) (normalize b)
 | Mul a b => pmul (normalize a) (normalize b)
 | Neg a => scale (-1) (normalize a) end.
Theorem normalize_sound : forall e x, eval (normalize e) x = denote e x.
Proof.
 induction e; intro x; simpl.
 - ring.
 - ring.
 - rewrite eval_add, IHe1, IHe2. reflexivity.
 - rewrite eval_mul, IHe1, IHe2. reflexivity.
 - rewrite eval_scale, IHe. ring.
Qed.

Definition zero_poly (p:poly) : bool := forallb (Z.eqb 0) p.
Lemma zero_sound : forall p, zero_poly p = true -> forall x, eval p x = 0.
Proof.
 induction p as [|a p IH]; intros H x; simpl.
 - reflexivity.
 - unfold zero_poly in H. simpl in H. apply andb_true_iff in H as [Ha Hp].
   apply Z.eqb_eq in Ha. change (zero_poly p = true) in Hp.
   rewrite (IH Hp x). rewrite <- Ha. ring.
Qed.
Definition check (a b:expr) : bool :=
 zero_poly (padd (normalize a) (scale (-1) (normalize b))).
Theorem check_sound : forall a b, check a b = true -> forall x, denote a x = denote b x.
Proof.
 intros a b H x. unfold check in H.
 pose proof (zero_sound _ H x) as E.
 rewrite eval_add, eval_scale, !normalize_sound in E.
 apply Z.sub_eq_0_iff. replace (denote a x - denote b x) with
 (denote a x + -1 * denote b x) by ring. exact E.
Qed.

Print Assumptions normalize_sound.
Print Assumptions check_sound.
