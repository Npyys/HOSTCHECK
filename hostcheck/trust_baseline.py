# -*- coding: utf-8 -*-
"""受信任根证书基线：内置主流公共 CA 与主流设备厂商（OEM）根证书的持有者关键字。

判定方式：根证书的 Subject 或 Issuer 字符串中包含下列任一机构关键字，即视为
“主流基线内根证书”；否则列为待核对的未知根证书（R-17，中危）。

基线只覆盖公共信任的证书颁发机构与常见整机/主板厂商，不包含个人、企业内部 CA
或第三方工具自行安装的根证书。因此企业内网统一下发的私有根证书、调试代理
（如抓包工具）与游戏辅助工具安装的根证书会被列入待核对项，需要结合实际用途判断。
关键字统一小写匹配。
"""

PUBLIC_CA_KEYWORDS = (
    # 国际主流公共 CA 及其历史品牌
    "digicert", "baltimore", "cybertrust", "certum", "unizeto", "comodo",
    "usertrust", "sectigo", "entrust", "globalsign", "go daddy", "godaddy",
    "starfield", "harica", "hellenic", "identrust", "isrg",
    "internet security research", "microsoft", "ssl.com", "ssl corporation",
    "startcom", "symantec", "thawte", "verisign", "utn", "geotrust",
    "equifax", "securetrust", "trustwave", "affirmtrust", "buypass",
    "quovadis", "swisssign", "actalis", "camerfirma", "cfca",
    "china financial", "d-trust", "deutsche telekom", "telekom security",
    "t-telesec", "twca", "chunghwa", "hongkong post", "microsec", "netlock",
    "oiste", "emsign", "emudhra", "epki", "tubitak", "visa", "wellssecure",
    "wosign", "wotrus", "gdca", "sheca", "unitrust", "certigna",
    "certinomis", "certisign", "luxtrust", "e-tugra", "telia", "sonera",
    "atos", "cisco", "google trust services", "gts root", "amazon root",
    "apple root", "certplus", "certificates", "trustasia", "autoridad de certificacion",
    "agenecia", "firmaprofesional", "izenpe", "ac raiz", "sgtrust",
    # 主流整机 / 主板 / 芯片厂商预置根证书
    "acer", "asustek", "asus", "lenovo", "hewlett-packard", "hp inc", "dell",
    "intel", "amd", "realtek", "insyde", "american megatrends", "phoenix technologies",
    "broadcom", "marvell", "qualcomm", "nvidia", "samsung", "lg electronics",
    "xiaomi", "huawei", "honor", "tecno", "transsion", "oppo", "vivo",
    "oneplus", "meizu", "zte", "dynabook", "toshiba", "fujitsu", "msi",
    "micro-star", "gigabyte", "clevo", "quanta", "compal", "wistron", "pegatron",
)

BASELINE_DESC = "内置主流公共 CA 与主流整机/主板厂商根证书关键字基线（共 %d 项）" % len(PUBLIC_CA_KEYWORDS)


def is_mainstream_root(subject, issuer=""):
    """Subject 或 Issuer 命中基线关键字时返回 True。"""
    text = ((subject or "") + " " + (issuer or "")).lower()
    if not text.strip():
        return False
    return any(k in text for k in PUBLIC_CA_KEYWORDS)