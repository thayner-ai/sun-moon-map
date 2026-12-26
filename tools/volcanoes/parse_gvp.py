"""Parse the GVP 'Basic List of Holocene Volcanoes' SpreadsheetML export (volcano.si.edu/database/list_volcano_holocene_excel.cfm).
The export has unescaped '<' inside text ("(< 15 km)"), so it is read with regexes, not an XML parser."""
import re, html, sys
def rows(path):
    s=open(path,encoding='utf-8',errors='replace').read()
    out=[]
    for r in re.findall(r'<Row[^>]*>(.*?)</Row>',s,re.S):
        vals=[]
        for attrs,body in re.findall(r'<Cell([^>]*)>(.*?)</Cell>',r,re.S):
            m=re.search(r'ss:Index="(\d+)"',attrs)
            if m:
                while len(vals)<int(m.group(1))-1: vals.append('')
            d=re.search(r'<Data[^>]*>(.*?)</Data>',body,re.S)
            vals.append(html.unescape(d.group(1)).strip() if d else '')
        out.append(vals)
    return out
if __name__=='__main__':
    R=rows(sys.argv[1])
    for r in R[:4]: print(r)
    print(len(R)-2)
