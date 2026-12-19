// Bài đọc ngắn cho N3. Nội dung do app tự viết (không lấy từ sách), dùng từ vựng và ngữ pháp của từng bài.
// Mỗi bài: {t: tiêu đề, jp: [các câu], vn: bản dịch, q: [{q, a, o (đáp án sai), vn}]}
LV("n3").read = {
101: {t: "新しい部屋を探す", jp: [
  "来月から大学の近くに引っ越すことになりました。",
  "不動産屋で「駅から歩いて十分以内で、日当たりのいい部屋を紹介していただけないでしょうか」と頼みました。",
  "見せてもらった物件は、まるでホテルのようにきれいでした。",
  "でも、家賃は思ったより高かったです。",
  "どんなに部屋がよくても、毎月払えなければ意味がありません。",
  "もう少し郊外の物件と比べてから決めることにしました。"],
  vn: "Từ tháng sau tôi sẽ chuyển đến gần trường đại học. Ở văn phòng nhà đất, tôi nhờ: \"Anh có thể giới thiệu cho tôi một phòng đón nắng tốt, đi bộ từ ga trong vòng 10 phút được không?\". Căn được xem sạch đẹp cứ như khách sạn. Nhưng tiền thuê cao hơn tôi nghĩ. Phòng tốt đến đâu mà không trả nổi hằng tháng thì cũng vô nghĩa. Tôi quyết định so sánh thêm với các căn ở ngoại ô rồi mới chọn.",
  q: [
    {q: "「私」はどんな部屋を頼みましたか。", a: "駅に近くて日当たりのいい部屋", o: ["家賃が一番高い部屋", "ホテルの中の部屋"], vn: "Tôi đã nhờ tìm phòng như thế nào?"},
    {q: "見せてもらった部屋の問題は何でしたか。", a: "家賃が高いこと", o: ["汚いこと", "駅から遠いこと"], vn: "Vấn đề của căn phòng là gì?"},
    {q: "「私」はこれからどうしますか。", a: "郊外の物件と比べてから決める", o: ["すぐにその部屋を契約する", "引っ越しをやめる"], vn: "Tiếp theo tôi sẽ làm gì?"}]},
102: {t: "病院で驚いたこと", jp: [
  "先週、熱が出たので病院へ行ったら、待合室がいっぱいでした。",
  "受付の人に「インフルエンザみたいですね」と言われました。",
  "日本語の「インフル」というのは「インフルエンザ」を略した言葉だそうです。",
  "日本人はこのように長い外来語をよく短くします。",
  "検査をしたら、ただの風邪でした。",
  "薬局で薬をもらって家に帰ったら、もう熱は下がっていました。"],
  vn: "Tuần trước tôi bị sốt nên đi bệnh viện, thì phòng chờ đã kín người. Người ở quầy tiếp tân bảo: \"Có vẻ là cúm nhỉ\". Nghe nói \"infuru\" trong tiếng Nhật là từ rút gọn của \"influenza\". Người Nhật hay rút ngắn những từ ngoại lai dài như vậy. Xét nghiệm xong thì hóa ra chỉ là cảm thường. Lấy thuốc ở hiệu thuốc rồi về nhà thì cơn sốt đã hạ.",
  q: [
    {q: "病院へ行ったとき、待合室はどうでしたか。", a: "人がたくさんいた", o: ["だれもいなかった", "閉まっていた"], vn: "Khi đến bệnh viện, phòng chờ thế nào?"},
    {q: "「インフル」というのは何ですか。", a: "インフルエンザを短くした言葉", o: ["新しい薬の名前", "病院の名前"], vn: "\"Infuru\" là gì?"},
    {q: "検査の結果はどうでしたか。", a: "ただの風邪だった", o: ["インフルエンザだった", "入院が必要だった"], vn: "Kết quả xét nghiệm thế nào?"}]},
103: {t: "休みをもらいたい", jp: [
  "来月、国から両親が来ることになりました。",
  "日本の会社では急に休むのは難しいので、早めに上司に相談することにしました。",
  "「申し訳ありませんが、来月の十日から三日間休ませていただけませんか」と言うと、上司は「その週は忙しいけど、仕方がないね」と許可してくれました。",
  "休みの前に、仕事を同僚に任せなければなりません。",
  "忙しそうな同僚に頼むのは悪いので、できることは全部自分でやっておくつもりです。"],
  vn: "Tháng sau bố mẹ tôi sẽ từ quê sang. Ở công ty Nhật, nghỉ đột xuất rất khó nên tôi quyết định bàn với cấp trên sớm. Tôi nói: \"Xin lỗi anh, anh có thể cho tôi nghỉ 3 ngày từ mùng 10 tháng sau được không ạ?\", cấp trên đáp: \"Tuần đó bận nhưng đành vậy\" và cho phép. Trước khi nghỉ, tôi phải giao việc cho đồng nghiệp. Nhờ đồng nghiệp trông có vẻ bận thì ngại, nên việc gì làm được tôi định tự làm hết trước.",
  q: [
    {q: "どうして休みが必要ですか。", a: "両親が国から来るから", o: ["病気だから", "出張があるから"], vn: "Vì sao cần nghỉ?"},
    {q: "上司は何と答えましたか。", a: "忙しいけど休んでもいいと言った", o: ["休んではいけないと言った", "一週間休んでもいいと言った"], vn: "Cấp trên đã trả lời thế nào?"},
    {q: "「私」は休みの前に何をするつもりですか。", a: "できる仕事を自分でやっておく", o: ["同僚に全部頼む", "新しい仕事を始める"], vn: "Trước khi nghỉ, tôi định làm gì?"}]},
104: {t: "若者の言葉", jp: [
  "最近、若者の間で短い言葉が流行しているということだ。",
  "メッセージの返信も、スタンプだけで済ませちゃう人が多い。",
  "年上の人は「意味がわからない」と言いたがるが、言葉が変わるのは自然なことである。",
  "昔の若者も、新しい言葉を作って大人を困らせていたのだ。",
  "ただ、仕事のメールでは丁寧な表現を使っとかないと、相手に失礼になるので気をつけよう。"],
  vn: "Nghe nói gần đây trong giới trẻ đang thịnh hành những từ ngắn. Trả lời tin nhắn cũng có nhiều người chỉ gửi sticker cho xong. Người lớn tuổi hay muốn nói \"chẳng hiểu gì cả\", nhưng ngôn ngữ thay đổi là điều tự nhiên. Giới trẻ ngày xưa cũng từng tạo từ mới làm người lớn bối rối. Có điều, trong email công việc phải dùng cách nói lịch sự, không thì sẽ thất lễ với đối phương, nên hãy chú ý.",
  q: [
    {q: "最近の若者の間で何が流行していますか。", a: "短い言葉", o: ["長い手紙", "古い歌"], vn: "Gần đây giới trẻ thịnh hành điều gì?"},
    {q: "筆者は言葉が変わることをどう思っていますか。", a: "自然なことだ", o: ["悪いことだ", "止めるべきだ"], vn: "Tác giả nghĩ gì về việc ngôn ngữ thay đổi?"},
    {q: "仕事のメールで気をつけることは何ですか。", a: "丁寧な表現を使うこと", o: ["スタンプを使うこと", "短く書くこと"], vn: "Điều cần chú ý trong email công việc là gì?"}]},
105: {t: "道に迷った日", jp: [
  "初めての町で友達の家に行こうとしたが、道に迷ってしまった。",
  "地図を見ながら歩いたのに、同じ交差点に何度も戻ってきた。",
  "困っていたところに、親切なおばあさんが声をかけてくれた。",
  "「あの角を曲がって、突き当たりを右ですよ」と教えてくれた。",
  "友達に話すと「スマホがあるんじゃない？」と笑われた。",
  "でも、あのおばあさんのことは、きっといい思い出になるだろう。"],
  vn: "Ở một thị trấn lạ, tôi định đến nhà bạn thì bị lạc đường. Đã vừa xem bản đồ vừa đi mà vẫn cứ quay lại cùng một ngã tư mấy lần. Đúng lúc đang bối rối thì một bà cụ tốt bụng bắt chuyện. Bà chỉ: \"Rẽ ở góc kia, đến cuối đường thì sang phải nhé\". Kể với bạn thì bị cười: \"Có điện thoại mà nhỉ?\". Nhưng chuyện bà cụ ấy chắc chắn sẽ thành một kỷ niệm đẹp.",
  q: [
    {q: "「私」はどこへ行こうとしていましたか。", a: "友達の家", o: ["駅", "病院"], vn: "Tôi định đi đâu?"},
    {q: "だれが道を教えてくれましたか。", a: "おばあさん", o: ["警察官", "友達"], vn: "Ai đã chỉ đường?"},
    {q: "友達は何と言いましたか。", a: "スマホを使えばいいのにと言った", o: ["一緒に探そうと言った", "地図を買おうと言った"], vn: "Bạn tôi đã nói gì?"}]},
106: {t: "日本語の勉強", jp: [
  "留学して三か月になる。",
  "最初は日本人が何を言っているのか全然わからなかったが、だんだん聞き取れるようになってきた。",
  "先生に「漢字ばかり覚えていないで、もっと話す練習をしたほうがいい」と言われた。",
  "それで、地域の交流会に参加することにした。",
  "上手に話せたつもりでも、相手に通じないこともある。",
  "でも、これからも続けていけば、どんどん上手になっていくと思う。"],
  vn: "Tôi du học đã được 3 tháng. Lúc đầu hoàn toàn không hiểu người Nhật nói gì, nhưng dần dần đã nghe được. Thầy bảo: \"Đừng chỉ toàn học kanji, nên luyện nói nhiều hơn\". Vì thế tôi quyết định tham gia buổi giao lưu ở địa phương. Có khi tưởng mình đã nói tốt mà đối phương vẫn không hiểu. Nhưng tôi nghĩ nếu tiếp tục từ giờ trở đi thì sẽ ngày càng giỏi lên.",
  q: [
    {q: "「私」は日本に来てどのぐらいですか。", a: "三か月", o: ["三年", "三週間"], vn: "Tôi đến Nhật bao lâu rồi?"},
    {q: "先生は何をしたほうがいいと言いましたか。", a: "話す練習", o: ["漢字の練習", "書く練習"], vn: "Thầy bảo nên làm gì?"},
    {q: "「私」はどうして交流会に参加しましたか。", a: "話す練習をするため", o: ["友達に誘われたから", "漢字を習うため"], vn: "Vì sao tôi tham gia buổi giao lưu?"}]},
107: {t: "ごみの分別", jp: [
  "日本ではごみを分別しなくてはならない。",
  "燃えるごみ、燃えないごみ、資源ごみなど、種類がたくさんあって、最初は本当に大変だった。",
  "間違えて出すと、持って行ってもらえないこともある。",
  "「面倒だなあ」と思ったが、慣れてしまえば難しくない。",
  "リサイクルするなら、ペットボトルはきれいに洗ってから出さなきゃいけない。",
  "小さなことだけど、環境のためにできることはやりたい。"],
  vn: "Ở Nhật phải phân loại rác. Có rất nhiều loại như rác cháy được, rác không cháy được, rác tái chế, lúc đầu thật vất vả. Bỏ nhầm thì có khi không được thu gom. Tôi từng nghĩ \"phiền thật\", nhưng quen rồi thì không khó. Nếu muốn tái chế thì phải rửa sạch chai nhựa rồi mới bỏ. Là việc nhỏ thôi nhưng điều gì làm được vì môi trường thì tôi muốn làm.",
  q: [
    {q: "最初、ごみの分別はどうでしたか。", a: "大変だった", o: ["簡単だった", "楽しかった"], vn: "Lúc đầu phân loại rác thế nào?"},
    {q: "間違えて出すと、どうなることがありますか。", a: "持って行ってもらえない", o: ["お金がもらえる", "褒められる"], vn: "Bỏ nhầm thì có thể xảy ra chuyện gì?"},
    {q: "ペットボトルを出す前に何をしますか。", a: "洗う", o: ["燃やす", "壊す"], vn: "Trước khi bỏ chai nhựa thì làm gì?"}]},
108: {t: "地震のとき", jp: [
  "夜中、寝ている間に大きな地震があった。",
  "揺れている間、私はベッドの中で動けなかった。",
  "揺れが止まるまで待って、それから電気をつけた。",
  "棚の上の皿が割れて、床に落ちたままになっていた。",
  "次の日、防災用品を買いに行った。",
  "地震によって被害は違うが、準備しておけば安心だ。",
  "週末までに家族と避難の場所を確認するつもりだ。"],
  vn: "Nửa đêm, trong lúc đang ngủ thì có trận động đất lớn. Suốt lúc rung lắc, tôi không cử động được trong giường. Tôi đợi đến khi hết rung rồi mới bật đèn. Đĩa trên kệ bị vỡ và vẫn nằm nguyên dưới sàn. Hôm sau tôi đi mua đồ phòng chống thiên tai. Thiệt hại khác nhau tùy trận động đất, nhưng chuẩn bị sẵn thì yên tâm. Trước cuối tuần tôi định cùng gia đình xác nhận nơi sơ tán.",
  q: [
    {q: "地震はいつありましたか。", a: "夜中", o: ["朝", "昼休み"], vn: "Động đất xảy ra khi nào?"},
    {q: "揺れが止まってから何をしましたか。", a: "電気をつけた", o: ["外に出た", "皿を洗った"], vn: "Hết rung thì đã làm gì?"},
    {q: "週末までに何をするつもりですか。", a: "家族と避難の場所を確認する", o: ["新しい皿を買う", "引っ越す"], vn: "Trước cuối tuần định làm gì?"}]},
109: {t: "店員の仕事", jp: [
  "コンビニでアルバイトを始めて半年になる。",
  "お客様に「お弁当、温めますか」と聞くのにも、もう慣れた。",
  "この仕事は思ったほど簡単ではない。",
  "品物を並べたり、配達の荷物を受け付けたり、することがたくさんある。",
  "大雪のため商品が届かなかった日は、苦情も多くて大変だった。",
  "でも、お客様の「ありがとう」ほどうれしいものはない。"],
  vn: "Bắt đầu làm thêm ở cửa hàng tiện lợi đã được nửa năm. Hỏi khách \"Anh có muốn hâm nóng cơm hộp không ạ?\" thì giờ đã quen. Công việc này không đơn giản như tôi nghĩ. Nào là xếp hàng hóa, nào là nhận gói hàng gửi, có rất nhiều việc. Hôm hàng không đến vì tuyết lớn, phàn nàn cũng nhiều nên rất vất vả. Nhưng không gì vui bằng câu \"cảm ơn\" của khách.",
  q: [
    {q: "アルバイトを始めてどのぐらいですか。", a: "半年", o: ["一年", "一か月"], vn: "Làm thêm được bao lâu rồi?"},
    {q: "大雪の日はどうして大変でしたか。", a: "商品が届かなくて苦情が多かったから", o: ["店が閉まったから", "お客様が一人も来なかったから"], vn: "Vì sao hôm tuyết lớn vất vả?"},
    {q: "「私」が一番うれしいことは何ですか。", a: "お客様に感謝されること", o: ["給料が上がること", "早く帰れること"], vn: "Điều tôi vui nhất là gì?"}]},
110: {t: "電車が来ない", jp: [
  "八時の電車に乗るはずだったのに、駅に着いたら電車が止まっていた。",
  "アナウンスによると、事故の結果、一時間ほど遅れるそうだ。",
  "今日は大事な会議があるので、遅れるはずがないと思っていた。",
  "急いで会社に電話したら、課長は「慌てないで、気をつけて来てください」と言ってくれた。",
  "結局、会議には間に合わなかったが、そのおかげで課長の優しさがわかった。",
  "こういうこともあるから、明日からは一本早い電車に乗ることにしよう。"],
  vn: "Đáng lẽ tôi lên chuyến tàu 8 giờ, nhưng đến ga thì tàu đã dừng. Theo thông báo, do tai nạn nên tàu chậm khoảng một tiếng. Hôm nay có cuộc họp quan trọng nên tôi đã nghĩ chắc chắn không thể đến muộn được. Vội gọi điện về công ty thì trưởng phòng bảo: \"Đừng hoảng, cứ cẩn thận mà đến\". Cuối cùng tôi không kịp họp, nhưng nhờ thế mà hiểu được sự tử tế của trưởng phòng. Vì có những chuyện như thế này, từ mai tôi sẽ đi chuyến sớm hơn một chuyến.",
  q: [
    {q: "電車はどうして止まっていましたか。", a: "事故があったから", o: ["大雪だったから", "工事をしていたから"], vn: "Vì sao tàu dừng?"},
    {q: "課長は何と言いましたか。", a: "慌てないで来てくださいと言った", o: ["すぐに来なさいと怒った", "今日は休んでくださいと言った"], vn: "Trưởng phòng đã nói gì?"},
    {q: "明日から「私」はどうしますか。", a: "一本早い電車に乗る", o: ["バスで行く", "会社の近くに引っ越す"], vn: "Từ mai tôi sẽ làm gì?"}]},
111: {t: "町のお祭り", jp: [
  "私の住んでいる町では、毎年夏に大きなお祭りがある。",
  "三百年以上続いている伝統的なお祭りらしい。",
  "今年は留学生の代表として、お神輿を担ぐことになった。",
  "友達に「せっかくだから浴衣を着てみたらどう？」と言われたので、着てみた。",
  "地元の人たちはみんな親切で、わからないことを丁寧に教えてくれた。",
  "日本の文化に触れずに帰国するのはもったいないと、心から思った。"],
  vn: "Ở thị trấn tôi sống, mỗi mùa hè có một lễ hội lớn. Nghe nói đó là lễ hội truyền thống đã kéo dài hơn 300 năm. Năm nay tôi được khiêng kiệu với tư cách đại diện du học sinh. Bạn bảo \"Đã có dịp thì thử mặc yukata xem sao?\" nên tôi đã mặc thử. Người địa phương ai cũng tốt bụng, tận tình chỉ cho tôi những điều không biết. Tôi thật lòng nghĩ rằng về nước mà không được tiếp xúc với văn hóa Nhật thì thật phí.",
  q: [
    {q: "お祭りはいつありますか。", a: "毎年夏", o: ["毎年冬", "三年に一回"], vn: "Lễ hội diễn ra khi nào?"},
    {q: "「私」は何として参加しましたか。", a: "留学生の代表", o: ["観光客", "会社の社長"], vn: "Tôi tham gia với tư cách gì?"},
    {q: "友達は何をすすめましたか。", a: "浴衣を着ること", o: ["写真を撮ること", "早く帰ること"], vn: "Bạn tôi đã khuyên gì?"}]},
112: {t: "雨の日の失敗", jp: [
  "昨日は朝寝坊したものだから、天気予報を見ないで家を出た。",
  "駅まで歩いている途中で、雨に降られてしまった。",
  "電車の中では隣の人に足を踏まれるし、本当についていない日だった。",
  "会社に着くと、窓を開けっぱなしにしていたせいで、机の上の書類がぬれていた。",
  "でも、同僚が乾かすのを手伝ってくれたおかげで、会議には間に合った。",
  "困ったときに助けてくれる人がいるのは、ありがたいことだ。"],
  vn: "Hôm qua vì ngủ dậy muộn nên tôi ra khỏi nhà mà không xem dự báo thời tiết. Đang đi bộ đến ga thì bị mưa. Trên tàu lại bị người bên cạnh giẫm vào chân, đúng là một ngày xui xẻo. Đến công ty thì vì để cửa sổ mở suốt nên giấy tờ trên bàn bị ướt. Nhưng nhờ đồng nghiệp giúp phơi khô nên tôi kịp cuộc họp. Lúc khó khăn có người giúp đỡ thật đáng quý.",
  q: [
    {q: "どうして天気予報を見ませんでしたか。", a: "寝坊したから", o: ["テレビが壊れたから", "晴れていたから"], vn: "Vì sao không xem dự báo thời tiết?"},
    {q: "書類はどうしてぬれていましたか。", a: "窓が開いていたから", o: ["コーヒーをこぼしたから", "雨の中で読んだから"], vn: "Vì sao giấy tờ bị ướt?"},
    {q: "会議に間に合ったのはなぜですか。", a: "同僚が手伝ってくれたから", o: ["電車が早く着いたから", "会議が中止になったから"], vn: "Vì sao kịp cuộc họp?"}]}
};
