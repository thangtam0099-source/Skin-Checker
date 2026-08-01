// seed.js — Nap du lieu mau ban dau (chi chay 1 lan, hoac khi muon reset).
// Chay: node seed.js
const bcrypt = require("bcrypt");
const db = require("./db");

const DB_INGREDIENTS = [
{inci:"Aqua",common_name:"Nước",category:"Dung môi",functions:["Dung môi nền"],skin_types:["Da dầu","Da khô","Da hỗn hợp","Da thường","Da mụn","Da nhạy cảm"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["water","h2o","nuoc"],description:"Dung môi nền hoà tan các thành phần khác, luôn đứng đầu bảng INCI ở sản phẩm dạng nước.",references:["CosIng"]},
{inci:"Niacinamide",common_name:"Vitamin B3",category:"Hoạt chất",functions:["Làm sáng da","Giảm tiết dầu","Kháng viêm","Phục hồi hàng rào bảo vệ da"],skin_types:["Da dầu","Da hỗn hợp","Da thường","Da mụn"],comedogenic:0,irritation:1,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["vitamin b3","niacinamid"],description:"Hoạt chất đa chức năng: hỗ trợ làm sáng, kiểm soát dầu, củng cố hàng rào bảo vệ da.",references:["CosIng","PubMed"]},
{inci:"Panthenol",common_name:"Pro-Vitamin B5",category:"Hoạt chất",functions:["Phục hồi hàng rào bảo vệ da","Dưỡng ẩm"],skin_types:["Da khô","Da thường","Da nhạy cảm","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["pro-vitamin b5","d-panthenol"],description:"Làm dịu, hỗ trợ phục hồi và giữ ẩm cho da.",references:["CosIng","PubMed"]},
{inci:"Ceramide NP",common_name:"Ceramide",category:"Hoạt chất",functions:["Phục hồi hàng rào bảo vệ da","Dưỡng ẩm"],skin_types:["Da khô","Da nhạy cảm","Da thường","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["ceramide","ceramide 3"],description:"Lipid tự nhiên của da, củng cố hàng rào bảo vệ và giảm mất nước qua da.",references:["CosIng","PubMed"]},
{inci:"Ascorbic Acid",common_name:"Vitamin C (L-AA)",category:"Hoạt chất",functions:["Làm sáng da","Chống oxy hóa","Chống lão hóa"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:3,pregnancy:"Safe",safety:"Medium",evidence:"Strong",aliases:["vitamin c","l-ascorbic acid","l-aa"],description:"Chống oxy hóa mạnh, hỗ trợ làm sáng và kích thích collagen; dễ gây châm nhẹ ở da nhạy cảm.",references:["CosIng","PubMed"]},
{inci:"Sodium Ascorbyl Phosphate",common_name:"Vitamin C bền (SAP)",category:"Hoạt chất",functions:["Làm sáng da","Chống oxy hóa"],skin_types:["Da dầu","Da hỗn hợp","Da nhạy cảm","Da mụn"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["sap","vitamin c sap"],description:"Dẫn xuất Vitamin C ổn định, dịu nhẹ hơn Ascorbic Acid.",references:["CosIng"]},
{inci:"Retinol",common_name:"Vitamin A",category:"Hoạt chất",functions:["Chống lão hóa","Trị mụn"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:6,pregnancy:"Không khuyến nghị",safety:"Medium",evidence:"Strong",aliases:["retinol","vitamin a"],description:"Hoạt chất chống lão hóa hàng đầu, thúc đẩy tái tạo tế bào; cần dùng ban đêm và tăng dần liều.",references:["CIR","PubMed"]},
{inci:"Tranexamic Acid",common_name:"Axit Tranexamic",category:"Hoạt chất",functions:["Làm sáng da"],skin_types:["Da thường","Da hỗn hợp","Da nhạy cảm"],comedogenic:0,irritation:1,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["tranexamic acid","tta"],description:"Hỗ trợ làm mờ thâm nám bằng cách ức chế quá trình tạo sắc tố.",references:["PubMed"]},
{inci:"Alpha-Arbutin",common_name:"Arbutin",category:"Hoạt chất",functions:["Làm sáng da"],skin_types:["Da thường","Da hỗn hợp","Da dầu"],comedogenic:0,irritation:1,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["arbutin","alpha arbutin"],description:"Ức chế tyrosinase, hỗ trợ làm sáng và mờ thâm.",references:["CosIng"]},
{inci:"Salicylic Acid",common_name:"BHA",category:"Hoạt chất",functions:["Trị mụn"],skin_types:["Da dầu","Da hỗn hợp","Da mụn"],comedogenic:0,irritation:5,pregnancy:"Không khuyến nghị",safety:"Medium",evidence:"Strong",aliases:["bha","salicylic acid"],description:"Tẩy tế bào chết gốc dầu, làm sạch sâu lỗ chân lông, hỗ trợ trị mụn.",references:["CIR","PubMed"]},
{inci:"Glycolic Acid",common_name:"AHA",category:"Hoạt chất",functions:["Chống lão hóa","Trị mụn"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:6,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Strong",aliases:["aha","glycolic acid"],description:"Tẩy tế bào chết bề mặt, cải thiện kết cấu và tông màu da.",references:["CIR"]},
{inci:"Lactic Acid",common_name:"AHA dịu nhẹ",category:"Hoạt chất",functions:["Chống lão hóa","Dưỡng ẩm"],skin_types:["Da thường","Da khô","Da hỗn hợp","Da nhạy cảm"],comedogenic:0,irritation:3,pregnancy:"Chưa đủ dữ liệu",safety:"High",evidence:"Strong",aliases:["lactic acid"],description:"AHA dịu nhẹ hơn Glycolic, đồng thời có tính hút ẩm.",references:["CIR"]},
{inci:"Mandelic Acid",common_name:"AHA phân tử lớn",category:"Hoạt chất",functions:["Chống lão hóa","Trị mụn"],skin_types:["Da nhạy cảm","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:2,pregnancy:"Chưa đủ dữ liệu",safety:"High",evidence:"Moderate",aliases:["mandelic acid"],description:"AHA phân tử lớn, thẩm thấu chậm nên ít kích ứng hơn.",references:["CIR"]},
{inci:"Azelaic Acid",common_name:"Axit Azelaic",category:"Hoạt chất",functions:["Trị mụn","Làm sáng da","Kháng viêm"],skin_types:["Da mụn","Da dầu","Da nhạy cảm"],comedogenic:0,irritation:2,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["azelaic acid"],description:"Kháng viêm, hỗ trợ trị mụn và làm đều màu da, an toàn cho thai kỳ.",references:["CIR","PubMed"]},
{inci:"Benzoyl Peroxide",common_name:"BPO",category:"Hoạt chất",functions:["Trị mụn"],skin_types:["Da dầu","Da mụn"],comedogenic:0,irritation:7,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Strong",aliases:["bpo","benzoyl peroxide"],description:"Kháng khuẩn mạnh, hiệu quả với mụn viêm nhưng dễ gây khô, bong tróc.",references:["CIR"]},
{inci:"Zinc PCA",common_name:"Kẽm PCA",category:"Hoạt chất",functions:["Giảm tiết dầu","Trị mụn"],skin_types:["Da dầu","Da mụn","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["zinc pca"],description:"Điều tiết bã nhờn, hỗ trợ kháng khuẩn nhẹ.",references:["CosIng"]},
{inci:"Tea Tree Oil",common_name:"Tinh dầu tràm trà",category:"Tinh dầu",functions:["Trị mụn","Kháng viêm"],skin_types:["Da dầu","Da mụn"],comedogenic:1,irritation:4,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["tea tree","melaleuca"],description:"Tinh dầu có tính kháng khuẩn tự nhiên, có thể gây kích ứng ở da nhạy cảm.",references:["CIR"]},
{inci:"Adenosine",common_name:"Adenosine",category:"Hoạt chất",functions:["Chống lão hóa"],skin_types:["Da thường","Da khô","Da hỗn hợp","Da nhạy cảm"],comedogenic:0,irritation:0,pregnancy:"Chưa đủ dữ liệu",safety:"High",evidence:"Moderate",aliases:["adenosine"],description:"Hỗ trợ giảm nếp nhăn, được công nhận là hoạt chất chống lão hóa tại một số thị trường châu Á.",references:["CosIng"]},
{inci:"Palmitoyl Pentapeptide-4",common_name:"Peptide",category:"Hoạt chất",functions:["Chống lão hóa"],skin_types:["Da thường","Da khô","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Chưa đủ dữ liệu",safety:"High",evidence:"Moderate",aliases:["peptide","matrixyl"],description:"Peptide tín hiệu, hỗ trợ kích thích tổng hợp collagen.",references:["CosIng"]},
{inci:"Copper Tripeptide-1",common_name:"Copper Peptide",category:"Hoạt chất",functions:["Chống lão hóa","Phục hồi hàng rào bảo vệ da"],skin_types:["Da thường","Da khô"],comedogenic:0,irritation:1,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["copper peptide","ghk-cu"],description:"Peptide đồng, hỗ trợ phục hồi và chống lão hóa.",references:["PubMed"]},
{inci:"Centella Asiatica Extract",common_name:"Rau má",category:"Chiết xuất thực vật",functions:["Kháng viêm","Phục hồi hàng rào bảo vệ da"],skin_types:["Da nhạy cảm","Da mụn","Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["centella","cica","rau ma"],description:"Làm dịu, hỗ trợ phục hồi da tổn thương và giảm viêm.",references:["PubMed"]},
{inci:"Camellia Sinensis Leaf Extract",common_name:"Trà xanh",category:"Chiết xuất thực vật",functions:["Chống oxy hóa","Kháng viêm"],skin_types:["Da dầu","Da mụn","Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["green tea","tra xanh"],description:"Chống oxy hóa, hỗ trợ làm dịu da.",references:["PubMed"]},
{inci:"Allantoin",common_name:"Allantoin",category:"Hoạt chất",functions:["Kháng viêm","Phục hồi hàng rào bảo vệ da"],skin_types:["Da nhạy cảm","Da khô","Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["allantoin"],description:"Làm dịu, hỗ trợ tái tạo da.",references:["CosIng"]},
{inci:"Bisabolol",common_name:"Bisabolol",category:"Hoạt chất",functions:["Kháng viêm"],skin_types:["Da nhạy cảm","Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["bisabolol","alpha-bisabolol"],description:"Chiết xuất từ hoa cúc, có tính làm dịu.",references:["CosIng"]},
{inci:"Hyaluronic Acid",common_name:"HA",category:"Chất dưỡng ẩm",functions:["Dưỡng ẩm"],skin_types:["Da dầu","Da khô","Da hỗn hợp","Da thường","Da mụn","Da nhạy cảm"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["ha","sodium hyaluronate"],description:"Hút ẩm mạnh, giữ nước cho da ở mọi loại da.",references:["CosIng","PubMed"]},
{inci:"Sodium Hyaluronate",common_name:"HA phân tử nhỏ",category:"Chất dưỡng ẩm",functions:["Dưỡng ẩm"],skin_types:["Da dầu","Da khô","Da hỗn hợp","Da thường","Da mụn"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["sodium hyaluronate"],description:"Dạng muối của HA, thẩm thấu sâu hơn.",references:["CosIng"]},
{inci:"Glycerin",common_name:"Glycerin",category:"Chất dưỡng ẩm",functions:["Dưỡng ẩm"],skin_types:["Da dầu","Da khô","Da hỗn hợp","Da thường","Da mụn","Da nhạy cảm"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["glycerin","glycerol"],description:"Chất giữ ẩm cơ bản, an toàn cho hầu hết loại da.",references:["CosIng"]},
{inci:"Butylene Glycol",common_name:"Butylene Glycol",category:"Chất dưỡng ẩm",functions:["Dưỡng ẩm"],skin_types:["Da dầu","Da khô","Da hỗn hợp","Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["butylene glycol"],description:"Chất giữ ẩm kiêm dung môi hỗ trợ hoà tan thành phần khác.",references:["CosIng"]},
{inci:"Propanediol",common_name:"Propanediol",category:"Chất dưỡng ẩm",functions:["Dưỡng ẩm"],skin_types:["Da dầu","Da khô","Da hỗn hợp","Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["propanediol"],description:"Dung môi/dưỡng ẩm gốc thực vật, thay thế cho glycol truyền thống.",references:["CosIng"]},
{inci:"Squalane",common_name:"Squalane",category:"Chất làm mềm",functions:["Dưỡng ẩm"],skin_types:["Da khô","Da thường","Da hỗn hợp"],comedogenic:1,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["squalane"],description:"Làm mềm da, khoá ẩm, kết cấu nhẹ.",references:["CosIng"]},
{inci:"Shea Butter",common_name:"Bơ hạt mỡ",category:"Chất làm mềm",functions:["Dưỡng ẩm"],skin_types:["Da khô","Da thường"],comedogenic:2,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["butyrospermum parkii","shea butter"],description:"Làm mềm da, giàu axit béo, phù hợp da khô.",references:["CosIng"]},
{inci:"Dimethicone",common_name:"Silicone",category:"Chất làm mềm",functions:["Dưỡng ẩm"],skin_types:["Da thường","Da hỗn hợp","Da dầu"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["dimethicone","silicone"],description:"Tạo lớp màng mềm mịn, khoá ẩm, không gây bít tắc theo dữ liệu hiện có.",references:["CosIng"]},
{inci:"Cetearyl Alcohol",common_name:"Cồn béo",category:"Chất nhũ hóa",functions:["Ổn định kết cấu"],skin_types:["Da thường","Da khô","Da hỗn hợp"],comedogenic:1,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["cetearyl alcohol"],description:"Cồn béo, khác với cồn khô (Alcohol Denat.), giúp ổn định kết cấu và làm mềm da.",references:["CosIng"]},
{inci:"Cetyl Alcohol",common_name:"Cồn béo",category:"Chất nhũ hóa",functions:["Ổn định kết cấu"],skin_types:["Da thường","Da khô"],comedogenic:1,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["cetyl alcohol"],description:"Cồn béo làm mềm và ổn định nhũ tương.",references:["CosIng"]},
{inci:"PEG-100 Stearate",common_name:"Chất nhũ hóa",category:"Chất nhũ hóa",functions:["Ổn định kết cấu"],skin_types:["Da thường","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Limited",aliases:["peg-100 stearate"],description:"Chất nhũ hóa giúp trộn đều pha dầu và nước.",references:["CosIng"]},
{inci:"Carbomer",common_name:"Carbomer",category:"Chất tạo kết cấu",functions:["Ổn định kết cấu"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["carbomer"],description:"Chất tạo gel, giúp sản phẩm có kết cấu đồng nhất.",references:["CosIng"]},
{inci:"Xanthan Gum",common_name:"Xanthan Gum",category:"Chất tạo kết cấu",functions:["Ổn định kết cấu"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["xanthan gum"],description:"Chất làm đặc tự nhiên gốc lên men.",references:["CosIng"]},
{inci:"Phenoxyethanol",common_name:"Chất bảo quản",category:"Chất bảo quản",functions:["Bảo quản"],skin_types:["Da thường","Da dầu","Da hỗn hợp","Da khô"],comedogenic:0,irritation:1,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["phenoxyethanol"],description:"Chất bảo quản phổ biến, được đánh giá an toàn ở nồng độ dưới 1%.",references:["CosIng","CIR"]},
{inci:"Ethylhexylglycerin",common_name:"Chất bảo quản hỗ trợ",category:"Chất bảo quản",functions:["Bảo quản"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["ethylhexylglycerin"],description:"Thường đi kèm Phenoxyethanol để tăng hiệu quả bảo quản.",references:["CosIng"]},
{inci:"Sodium Benzoate",common_name:"Chất bảo quản",category:"Chất bảo quản",functions:["Bảo quản"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["sodium benzoate"],description:"Chất bảo quản gốc muối benzoic acid.",references:["CosIng"]},
{inci:"Potassium Sorbate",common_name:"Chất bảo quản",category:"Chất bảo quản",functions:["Bảo quản"],skin_types:["Da thường","Da dầu","Da hỗn hợp"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["potassium sorbate"],description:"Chất bảo quản nhẹ, thường kết hợp cùng Sodium Benzoate.",references:["CosIng"]},
{inci:"DMDM Hydantoin",common_name:"Chất giải phóng formaldehyde",category:"Chất bảo quản",functions:["Bảo quản"],skin_types:["Da thường"],comedogenic:0,irritation:6,pregnancy:"Không khuyến nghị",safety:"Low",evidence:"Strong",aliases:["dmdm hydantoin"],description:"Formaldehyde Releaser, có thể gây kích ứng và dị ứng ở một số người.",references:["CIR"]},
{inci:"Methylisothiazolinone",common_name:"MIT/MI",category:"Chất bảo quản",functions:["Bảo quản"],skin_types:["Da thường"],comedogenic:0,irritation:7,pregnancy:"Không khuyến nghị",safety:"Low",evidence:"Strong",aliases:["mit","mi","methylisothiazolinone","mci"],description:"Chất bảo quản dễ gây dị ứng tiếp xúc, nhiều thị trường đã hạn chế sử dụng.",references:["CIR"]},
{inci:"Parfum",common_name:"Hương liệu",category:"Hương liệu",functions:["Tạo mùi"],skin_types:["Da thường"],comedogenic:0,irritation:4,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Strong",aliases:["parfum","fragrance","hương liệu"],description:"Hỗn hợp hương liệu, là nguyên nhân dị ứng phổ biến ở da nhạy cảm.",references:["CIR"]},
{inci:"Linalool",common_name:"Thành phần hương",category:"Hương liệu",functions:["Tạo mùi"],skin_types:["Da thường"],comedogenic:0,irritation:3,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["linalool"],description:"Thành phần tạo mùi tự nhiên, có nguy cơ gây dị ứng khi oxy hoá.",references:["CIR"]},
{inci:"Limonene",common_name:"Thành phần hương",category:"Hương liệu",functions:["Tạo mùi"],skin_types:["Da thường"],comedogenic:0,irritation:3,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["limonene"],description:"Thành phần tạo mùi từ cam chanh, có nguy cơ gây dị ứng.",references:["CIR"]},
{inci:"Alcohol Denat.",common_name:"Cồn khô",category:"Dung môi",functions:["Dung môi","Tạo cảm giác khô thoáng"],skin_types:["Da dầu"],comedogenic:0,irritation:5,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Strong",aliases:["alcohol denat","denatured alcohol","sd alcohol"],description:"Cồn khô bay hơi nhanh, tạo cảm giác khô thoáng nhưng có thể làm mất nước nếu dùng nồng độ cao/lâu dài.",references:["CosIng"]},
{inci:"Titanium Dioxide",common_name:"Chống nắng vật lý",category:"UV Filter",functions:["Chống nắng"],skin_types:["Da nhạy cảm","Da mụn","Da thường"],comedogenic:1,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["titanium dioxide","ti02"],description:"Bộ lọc UV vật lý, phù hợp da nhạy cảm.",references:["CosIng","CIR"]},
{inci:"Zinc Oxide",common_name:"Chống nắng vật lý",category:"UV Filter",functions:["Chống nắng"],skin_types:["Da nhạy cảm","Da mụn","Da thường"],comedogenic:1,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["zinc oxide"],description:"Bộ lọc UV vật lý phổ rộng, dịu nhẹ cho da nhạy cảm và da mụn.",references:["CosIng","CIR"]},
{inci:"Disodium EDTA",common_name:"Chelating Agent",category:"Chelating Agent",functions:["Ổn định công thức"],skin_types:["Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["disodium edta","edta"],description:"Giúp ổn định công thức bằng cách khóa ion kim loại.",references:["CosIng"]},
{inci:"Citric Acid",common_name:"Điều chỉnh pH",category:"Điều chỉnh pH",functions:["Điều chỉnh pH"],skin_types:["Da thường"],comedogenic:0,irritation:1,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["citric acid"],description:"Điều chỉnh độ pH của sản phẩm.",references:["CosIng"]},
{inci:"Sodium Hydroxide",common_name:"Điều chỉnh pH",category:"Điều chỉnh pH",functions:["Điều chỉnh pH"],skin_types:["Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["sodium hydroxide"],description:"Điều chỉnh pH, thường có mặt với lượng rất nhỏ.",references:["CosIng"]},
{inci:"Tocopherol",common_name:"Vitamin E",category:"Chất chống oxy hóa",functions:["Chống oxy hóa"],skin_types:["Da khô","Da thường","Da hỗn hợp"],comedogenic:1,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Strong",aliases:["tocopherol","vitamin e"],description:"Chống oxy hóa, hỗ trợ bảo vệ sản phẩm và làn da khỏi gốc tự do.",references:["CosIng","PubMed"]},
{inci:"CI 77891",common_name:"Titanium Dioxide (màu)",category:"Chất tạo màu",functions:["Tạo màu"],skin_types:["Da thường"],comedogenic:0,irritation:0,pregnancy:"Safe",safety:"High",evidence:"Moderate",aliases:["ci 77891"],description:"Chất tạo màu trắng, thường thấy trong kem BB/CC.",references:["CosIng"]},
{inci:"Menthol",common_name:"Bạc hà the mát",category:"Hoạt chất",functions:["Tạo cảm giác mát"],skin_types:["Da dầu"],comedogenic:0,irritation:5,pregnancy:"Chưa đủ dữ liệu",safety:"Medium",evidence:"Moderate",aliases:["menthol"],description:"Tạo cảm giác the mát tức thì nhưng có thể gây kích ứng ở da nhạy cảm hoặc da đang tổn thương.",references:["CIR"]},
];

const SCORING_RULES = [
{ingredient:"Niacinamide",score:8,reason:"Hoạt chất đa chức năng, có nhiều bằng chứng khoa học về làm sáng và phục hồi da.",category:"active",level:"Cao",references:["CosIng","PubMed"]},
{ingredient:"Panthenol",score:5,reason:"Có bằng chứng tốt về khả năng làm dịu và phục hồi hàng rào bảo vệ da.",category:"active",level:"Trung bình",references:["PubMed"]},
{ingredient:"Ceramide NP",score:6,reason:"Bộ ba lipid tự nhiên giúp củng cố hàng rào bảo vệ da, bằng chứng khoa học mạnh.",category:"active",level:"Cao",references:["PubMed"]},
{ingredient:"Ascorbic Acid",score:6,reason:"Chống oxy hóa và làm sáng hiệu quả, tuy nhiên có thể gây châm nhẹ.",category:"active",level:"Trung bình",references:["PubMed"]},
{ingredient:"Retinol",score:7,reason:"Hoạt chất chống lão hóa có bằng chứng mạnh nhất hiện nay, nhưng cần thận trọng khi mang thai.",category:"active",level:"Cao",references:["PubMed","CIR"]},
{ingredient:"Azelaic Acid",score:7,reason:"Kháng viêm, hỗ trợ trị mụn và làm đều màu da, an toàn kể cả thai kỳ.",category:"active",level:"Cao",references:["PubMed","CIR"]},
{ingredient:"Salicylic Acid",score:5,reason:"Hiệu quả trong việc làm sạch lỗ chân lông và hỗ trợ trị mụn.",category:"active",level:"Trung bình",references:["PubMed"]},
{ingredient:"Hyaluronic Acid",score:4,reason:"Cấp ẩm hiệu quả, phù hợp mọi loại da.",category:"hydration",level:"Trung bình",references:["PubMed"]},
{ingredient:"Centella Asiatica Extract",score:4,reason:"Làm dịu và hỗ trợ phục hồi da tổn thương.",category:"active",level:"Trung bình",references:["PubMed"]},
{ingredient:"Parfum",score:-3,reason:"Có nguy cơ gây kích ứng đối với da nhạy cảm.",category:"fragrance",level:"Trung bình",references:["CIR"]},
{ingredient:"Linalool",score:-2,reason:"Thành phần tạo mùi có nguy cơ gây dị ứng ở một số người.",category:"fragrance",level:"Thấp",references:["CIR"]},
{ingredient:"Limonene",score:-2,reason:"Thành phần tạo mùi có nguy cơ gây dị ứng ở một số người.",category:"fragrance",level:"Thấp",references:["CIR"]},
{ingredient:"Alcohol Denat.",score:-2,reason:"Cồn khô có thể làm tăng khả năng mất nước của da khi dùng lâu dài hoặc với da khô, da nhạy cảm.",category:"solvent",level:"Trung bình",references:["CosIng"]},
{ingredient:"DMDM Hydantoin",score:-5,reason:"Là chất giải phóng formaldehyde, có nguy cơ gây kích ứng và dị ứng.",category:"controversial",level:"Cao",references:["CIR"]},
{ingredient:"Methylisothiazolinone",score:-6,reason:"MI/MCI là chất bảo quản dễ gây dị ứng tiếp xúc, nhiều thị trường đã hạn chế.",category:"controversial",level:"Cao",references:["CIR"]},
{ingredient:"Benzoyl Peroxide",score:-2,reason:"Hiệu quả trị mụn cao nhưng dễ gây khô và bong tróc nếu không dùng đúng cách.",category:"irritant",level:"Trung bình",references:["CIR"]},
{ingredient:"Menthol",score:-2,reason:"Tạo cảm giác mát tức thì nhưng có thể gây kích ứng, đặc biệt trên da tổn thương.",category:"irritant",level:"Thấp",references:["CIR"]},
{ingredient:"Tea Tree Oil",score:-1,reason:"Tinh dầu tự nhiên có thể gây kích ứng nhẹ ở một số loại da.",category:"irritant",level:"Thấp",references:["CIR"]},
];

const INTERACTION_RULES = [
{ingredients:["Retinol","Glycolic Acid"],message:"Retinol kết hợp AHA có thể gây kích ứng khi dùng chung trong cùng một chu trình — nên dùng cách buổi hoặc cách ngày."},
{ingredients:["Retinol","Salicylic Acid"],message:"Retinol kết hợp BHA có thể gây khô và kích ứng nếu dùng cùng lúc — nên tách buổi sáng/tối."},
{ingredients:["Ascorbic Acid","Niacinamide"],message:"Vitamin C và Niacinamide có thể kết hợp tốt trong các công thức hiện đại, hỗ trợ làm sáng da toàn diện."},
{ingredients:["Salicylic Acid","Benzoyl Peroxide"],message:"BHA kết hợp Benzoyl Peroxide dễ gây khô da — nên tăng cường dưỡng ẩm khi dùng chung."},
{ingredients:["Ascorbic Acid","Retinol"],message:"Vitamin C dạng L-AA và Retinol có độ pH hoạt động khác nhau — nên dùng vào hai buổi khác nhau (sáng/tối)."},
{ingredients:["Glycolic Acid","Lactic Acid"],message:"Kết hợp nhiều loại AHA cùng lúc có thể làm tăng tổng mức độ tẩy tế bào chết, dễ gây kích ứng nếu da chưa quen."},
];

const SAMPLE_PRODUCTS = [
{name:"Some By Mi AHA BHA PHA 30 Days Miracle Toner",ingredients_text:"Aqua, Glycolic Acid, Salicylic Acid, Lactic Acid, Niacinamide, Panthenol, Centella Asiatica Extract, Butylene Glycol, Xanthan Gum, Phenoxyethanol, Ethylhexylglycerin"},
{name:"The Ordinary Niacinamide 10% + Zinc 1%",ingredients_text:"Aqua, Niacinamide, Zinc PCA, Butylene Glycol, Propanediol, Carbomer, Sodium Hydroxide, Phenoxyethanol, Ethylhexylglycerin"},
{name:"CeraVe Moisturizing Lotion",ingredients_text:"Aqua, Glycerin, Cetearyl Alcohol, Ceramide NP, Dimethicone, Hyaluronic Acid, Phenoxyethanol, Carbomer, Disodium EDTA"},
];

function seed() {
  const insertIngredient = db.prepare(`
    INSERT OR IGNORE INTO ingredients
      (inci, common_name, category, functions, skin_types, comedogenic, irritation, pregnancy, safety, evidence, description, "references", aliases)
    VALUES (@inci, @common_name, @category, @functions, @skin_types, @comedogenic, @irritation, @pregnancy, @safety, @evidence, @description, @references, @aliases)
  `);
  const tx1 = db.transaction((rows) => {
    for (const r of rows) {
      insertIngredient.run({
        inci: r.inci,
        common_name: r.common_name,
        category: r.category,
        functions: JSON.stringify(r.functions),
        skin_types: JSON.stringify(r.skin_types),
        comedogenic: r.comedogenic,
        irritation: r.irritation,
        pregnancy: r.pregnancy,
        safety: r.safety,
        evidence: r.evidence,
        description: r.description,
        references: JSON.stringify(r.references),
        aliases: JSON.stringify(r.aliases),
      });
    }
  });
  tx1(DB_INGREDIENTS);

  const insertRule = db.prepare(`
    INSERT OR IGNORE INTO scoring_rules (ingredient, score, reason, category, level, "references")
    VALUES (@ingredient, @score, @reason, @category, @level, @references)
  `);
  const tx2 = db.transaction((rows) => {
    for (const r of rows) {
      insertRule.run({ ...r, references: JSON.stringify(r.references) });
    }
  });
  tx2(SCORING_RULES);

  const insertInteraction = db.prepare(`
    INSERT INTO interaction_rules (ingredients, message) VALUES (@ingredients, @message)
  `);
  const existingCount = db.prepare("SELECT COUNT(*) AS c FROM interaction_rules").get().c;
  if (existingCount === 0) {
    const tx3 = db.transaction((rows) => {
      for (const r of rows) {
        insertInteraction.run({ ingredients: JSON.stringify(r.ingredients), message: r.message });
      }
    });
    tx3(INTERACTION_RULES);
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (name, ingredients_text) VALUES (@name, @ingredients_text)
  `);
  const existingProducts = db.prepare("SELECT COUNT(*) AS c FROM products").get().c;
  if (existingProducts === 0) {
    const tx4 = db.transaction((rows) => {
      for (const r of rows) insertProduct.run(r);
    });
    tx4(SAMPLE_PRODUCTS);
  }

  // Tai khoan admin mac dinh — DOI MAT KHAU NGAY sau lan dang nhap dau tien.
  const existingAdmin = db.prepare("SELECT * FROM admin_users WHERE username = ?").get("admin");
  if (!existingAdmin) {
    const defaultPassword = process.env.ADMIN_PASSWORD || "SkinCheck@2026";
    const hash = bcrypt.hashSync(defaultPassword, 10);
    db.prepare("INSERT INTO admin_users (username, password_hash, role) VALUES (?, ?, 'admin')").run("admin", hash);
    console.log("Da tao tai khoan admin mac dinh:");
    console.log("  Username: admin");
    console.log(`  Password: ${defaultPassword}`);
    console.log("=> Hay dang nhap va doi mat khau ngay tai /admin/change-password");
  }

  console.log("Seed hoan tat.");
}

seed();
